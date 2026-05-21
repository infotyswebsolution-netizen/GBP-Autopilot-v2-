import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server'
import { createOAuth2Client, getGBPAccessToken } from '@/lib/gbp'
import { decrypt } from '@/lib/crypto'
import { resolveGBPLocation } from '@/lib/gbp-location'
import { NextResponse } from 'next/server'

interface GBPReview {
  reviewId: string
  reviewer: { displayName: string; profilePhotoUrl?: string }
  starRating: string
  comment?: string
  createTime: string
  reviewReply?: { comment: string; updateTime: string }
}

const STAR_MAP: Record<string, number> = {
  ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5,
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { businessId } = await request.json()

  const { data: business } = await supabase
    .from('businesses')
    .select('gbp_refresh_token_enc, gbp_account_id, gbp_location_id')
    .eq('id', businessId)
    .eq('owner_id', user.id)
    .single()

  if (!business) return NextResponse.json({ error: 'Business not found' }, { status: 404 })
  if (!business.gbp_refresh_token_enc) return NextResponse.json({ error: 'GBP not connected' }, { status: 400 })

  try {
    const refreshToken = decrypt(business.gbp_refresh_token_enc)
    const accessToken = await getGBPAccessToken(refreshToken)
    const serviceSupabase = createServiceRoleClient()

    // Auto-resolve account/location if not already saved
    let accountId = business.gbp_account_id
    let locationId = business.gbp_location_id

    if (!accountId || !locationId) {
      const location = await resolveGBPLocation(accessToken)
      accountId = location.accountId
      locationId = location.locationId
      await serviceSupabase.from('businesses').update({
        gbp_account_id: accountId,
        gbp_location_id: locationId,
        gbp_location_name: location.locationName,
      }).eq('id', businessId)
    }

    const parent = `accounts/${accountId}/locations/${locationId}`

    let res = await fetch(
      `https://mybusinessreviews.googleapis.com/v1/${parent}/reviews?pageSize=50`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )
    if (res.status === 403 || res.status === 404) {
      res = await fetch(
        `https://mybusiness.googleapis.com/v4/${parent}/reviews?pageSize=50`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      )
    }

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`GBP API error: ${err}`)
    }

    const data = await res.json()
    const reviews: GBPReview[] = data.reviews ?? []
    let count = 0

    for (const review of reviews) {
      const { error } = await serviceSupabase.from('reviews').upsert(
        {
          business_id: businessId,
          google_review_id: review.reviewId,
          reviewer_name: review.reviewer.displayName,
          reviewer_photo_url: review.reviewer.profilePhotoUrl ?? null,
          rating: STAR_MAP[review.starRating] ?? 3,
          comment: review.comment ?? null,
          reply_status: review.reviewReply ? 'replied' : 'pending',
          reply_body: review.reviewReply?.comment ?? null,
          replied_at: review.reviewReply?.updateTime ?? null,
          reviewed_at: review.createTime,
        },
        { onConflict: 'google_review_id' }
      )
      if (!error) count++
    }

    await serviceSupabase.from('activity_log').insert({
      business_id: businessId,
      action: 'reviews_synced',
      details: { count },
    })

    return NextResponse.json({ success: true, count })
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('sync-reviews error:', msg)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
