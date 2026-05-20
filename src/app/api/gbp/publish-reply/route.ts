import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server'
import { createOAuth2Client } from '@/lib/gbp'
import { decrypt } from '@/lib/crypto'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { businessId, reviewId, replyText } = await request.json()

  const { data: business } = await supabase
    .from('businesses')
    .select(
      'autopilot_enabled, gbp_refresh_token_enc, gbp_account_id, gbp_location_id'
    )
    .eq('id', businessId)
    .eq('owner_id', user.id)
    .single()

  if (!business?.autopilot_enabled) {
    return NextResponse.json({ error: 'AUTOPILOT_OFF' }, { status: 403 })
  }

  if (!business.gbp_refresh_token_enc) {
    return NextResponse.json({ error: 'GBP not connected' }, { status: 400 })
  }

  const { data: review } = await supabase
    .from('reviews')
    .select('google_review_id')
    .eq('id', reviewId)
    .single()

  if (!review) return NextResponse.json({ error: 'Review not found' }, { status: 404 })

  try {
    const refreshToken = decrypt(business.gbp_refresh_token_enc)
    const oauth2Client = createOAuth2Client()
    oauth2Client.setCredentials({ refresh_token: refreshToken })
    const { token: accessToken } = await oauth2Client.getAccessToken()

    if (business.gbp_account_id && business.gbp_location_id) {
      const name = `accounts/${business.gbp_account_id}/locations/${business.gbp_location_id}/reviews/${review.google_review_id}`
      const res = await fetch(
        `https://mybusinessreviews.googleapis.com/v1/${name}/reply`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ comment: replyText }),
        }
      )
      if (!res.ok) {
        const err = await res.text()
        throw new Error(`GBP API error: ${err}`)
      }
    }

    const serviceSupabase = createServiceRoleClient()
    await Promise.all([
      serviceSupabase
        .from('reviews')
        .update({
          reply_status: 'replied',
          reply_body: replyText,
          replied_at: new Date().toISOString(),
        })
        .eq('id', reviewId),
      serviceSupabase.from('activity_log').insert({
        business_id: businessId,
        action: 'review_replied',
        details: { review_id: reviewId },
      }),
    ])

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('publish-reply error:', error)
    return NextResponse.json({ error: 'Failed to publish reply' }, { status: 500 })
  }
}
