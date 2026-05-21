import { createServiceRoleClient } from '@/lib/supabase/server'
import { createOAuth2Client, getGBPAccessToken } from '@/lib/gbp'
import { encrypt } from '@/lib/crypto'
import { resolveGBPLocation } from '@/lib/gbp-location'

const successHtml = `<!DOCTYPE html>
<html>
<head><title>Connected</title></head>
<body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#fff;">
<div style="text-align:center;">
  <h2 style="font-weight:700;margin-bottom:8px;">Google Business Profile Connected!</h2>
  <p style="color:#6b7280;">You can close this window.</p>
  <script>
    if (window.opener) {
      window.opener.postMessage({ type: 'GBP_AUTH_SUCCESS' }, '*');
      setTimeout(function(){ window.close(); }, 1000);
    }
  </script>
</div>
</body>
</html>`

function errorHtml(msg: string): string {
  return `<!DOCTYPE html>
<html>
<head><title>Error</title></head>
<body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#fff;">
<div style="text-align:center;">
  <h2 style="font-weight:700;color:#ef4444;margin-bottom:8px;">Connection Failed</h2>
  <p style="color:#6b7280;max-width:400px;">${msg}</p>
</div>
</body>
</html>`
}

const HTML_HEADERS = { 'Content-Type': 'text/html' }

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const businessId = searchParams.get('state')

  if (!code || !businessId) {
    return new Response(errorHtml('Missing OAuth parameters.'), { headers: HTML_HEADERS })
  }

  try {
    const oauth2Client = createOAuth2Client()
    const { tokens } = await oauth2Client.getToken(code)

    if (!tokens.refresh_token) {
      return new Response(
        errorHtml('No refresh token received. Revoke app access at myaccount.google.com/permissions and try again.'),
        { headers: HTML_HEADERS }
      )
    }

    const encryptedToken = encrypt(tokens.refresh_token)

    // Auto-resolve account + location using legacy v4 API
    const accessToken = await getGBPAccessToken(tokens.refresh_token)
    const location = await resolveGBPLocation(accessToken)

    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from('businesses')
      .update({
        gbp_refresh_token_enc: encryptedToken,
        gbp_connected: true,
        gbp_account_id: location.accountId,
        gbp_location_id: location.locationId,
        gbp_location_name: location.locationName,
      })
      .eq('id', businessId)

    if (error) throw error

    return new Response(successHtml, { headers: HTML_HEADERS })
  } catch (error) {
    console.error('GBP callback error:', error)
    const msg = error instanceof Error ? error.message : 'Authentication failed. Please try again.'
    return new Response(errorHtml(msg), { headers: HTML_HEADERS })
  }
}
