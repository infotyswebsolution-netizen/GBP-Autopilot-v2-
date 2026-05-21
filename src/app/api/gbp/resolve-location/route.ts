import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server'
import { ensureGBPLocationIds } from '@/lib/gbp-business'
import { NextResponse } from 'next/server'

/** Backfill gbp_account_id / gbp_location_id for businesses connected before location auto-resolve. */
export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { businessId } = await request.json()
  if (!businessId) {
    return NextResponse.json({ error: 'businessId required' }, { status: 400 })
  }

  const { data: business } = await supabase
    .from('businesses')
    .select('gbp_refresh_token_enc, gbp_account_id, gbp_location_id, gbp_connected')
    .eq('id', businessId)
    .eq('owner_id', user.id)
    .single()

  if (!business) return NextResponse.json({ error: 'Business not found' }, { status: 404 })
  if (!business.gbp_connected || !business.gbp_refresh_token_enc) {
    return NextResponse.json({ error: 'GBP not connected' }, { status: 400 })
  }

  try {
    const serviceSupabase = createServiceRoleClient()
    const location = await ensureGBPLocationIds(serviceSupabase, businessId, business)
    return NextResponse.json({
      success: true,
      accountId: location.accountId,
      locationId: location.locationId,
      locationName: location.locationName,
    })
  } catch (error) {
    console.error('resolve-location error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to resolve GBP location' },
      { status: 500 }
    )
  }
}
