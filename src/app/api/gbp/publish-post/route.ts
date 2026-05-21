import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server'
import { createOAuth2Client } from '@/lib/gbp'
import { decrypt } from '@/lib/crypto'
import { ensureGBPLocationIds } from '@/lib/gbp-business'
import { gbpReviewsParent } from '@/lib/gbp-location'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { businessId, body, ctaType, scheduledFor, publish } = await request.json()

  const { data: business } = await supabase
    .from('businesses')
    .select('autopilot_enabled, gbp_refresh_token_enc, gbp_account_id, gbp_location_id, name')
    .eq('id', businessId)
    .eq('owner_id', user.id)
    .single()

  if (!business) return NextResponse.json({ error: 'Business not found' }, { status: 404 })

  const serviceSupabase = createServiceRoleClient()

  // Save draft
  const { data: contentItem, error: insertError } = await serviceSupabase
    .from('content_items')
    .insert({
      business_id: businessId,
      type: 'gbp_post',
      status: 'draft',
      body,
      cta_type: ctaType ?? null,
      scheduled_for: scheduledFor ?? null,
    })
    .select('id')
    .single()

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 })
  }

  if (!publish) {
    return NextResponse.json({ success: true, contentItemId: contentItem.id })
  }

  // Publish requires autopilot
  if (!business.autopilot_enabled) {
    return NextResponse.json({ error: 'AUTOPILOT_OFF' }, { status: 403 })
  }

  if (!business.gbp_refresh_token_enc) {
    return NextResponse.json({ error: 'GBP not connected' }, { status: 400 })
  }

  try {
    const location = await ensureGBPLocationIds(serviceSupabase, businessId, business)
    const refreshToken = decrypt(business.gbp_refresh_token_enc)
    const oauth2Client = createOAuth2Client()
    oauth2Client.setCredentials({ refresh_token: refreshToken })
    const { token: accessToken } = await oauth2Client.getAccessToken()

    const parent = gbpReviewsParent(location.accountId, location.locationId)
    const res = await fetch(`https://mybusiness.googleapis.com/v4/${parent}/localPosts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        languageCode: 'en-US',
        summary: body,
        callToAction: ctaType
          ? { actionType: ctaType.toUpperCase().replace(' ', '_') }
          : undefined,
        topicType: 'STANDARD',
      }),
    })
    if (!res.ok) {
      const err = await res.text()
      throw new Error(`GBP API error: ${err}`)
    }
    const gbpData = await res.json()

    await Promise.all([
      serviceSupabase
        .from('content_items')
        .update({
          status: 'published',
          published_at: new Date().toISOString(),
          external_id: gbpData.name ?? null,
        })
        .eq('id', contentItem.id),
      serviceSupabase.from('activity_log').insert({
        business_id: businessId,
        action: 'post_published',
        details: { content_item_id: contentItem.id },
      }),
    ])

    return NextResponse.json({ success: true, contentItemId: contentItem.id })
  } catch (error) {
    console.error('publish-post error:', error)
    await serviceSupabase
      .from('content_items')
      .update({ status: 'failed' })
      .eq('id', contentItem.id)
    return NextResponse.json({ error: 'Failed to publish post' }, { status: 500 })
  }
}
