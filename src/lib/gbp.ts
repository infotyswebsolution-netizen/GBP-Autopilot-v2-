import { google } from 'googleapis'

export function createOAuth2Client(redirectUri?: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const uri = redirectUri ?? `${process.env.NEXT_PUBLIC_APP_URL}/api/gbp/callback`

  return new google.auth.OAuth2(clientId, clientSecret, uri)
}

export function getGBPAuthUrl(businessId: string): string {
  const client = createOAuth2Client()
  return client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/business.manage'],
    prompt: 'consent',
    state: businessId,
  })
}

export async function getGBPAccessToken(refreshToken: string): Promise<string> {
  const client = createOAuth2Client()
  client.setCredentials({ refresh_token: refreshToken })
  const { token } = await client.getAccessToken()
  if (!token) throw new Error('Could not obtain access token')
  return token
}

export { resolveGBPLocation, gbpReviewsParent } from '@/lib/gbp-location'
export type { GBPLocationRef } from '@/lib/gbp-location'
