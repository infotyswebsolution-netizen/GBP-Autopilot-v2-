import type { SupabaseClient } from '@supabase/supabase-js'
import { decrypt } from '@/lib/crypto'
import { getGBPAccessToken, resolveGBPLocation } from '@/lib/gbp'
import type { GBPLocationRef } from '@/lib/gbp-location'

interface BusinessGBPRow {
  gbp_refresh_token_enc: string | null
  gbp_account_id: string | null
  gbp_location_id: string | null
}

export async function ensureGBPLocationIds(
  supabase: SupabaseClient,
  businessId: string,
  business: BusinessGBPRow
): Promise<GBPLocationRef> {
  if (business.gbp_account_id && business.gbp_location_id) {
    return {
      accountId: business.gbp_account_id,
      locationId: business.gbp_location_id,
      locationName: null,
    }
  }

  if (!business.gbp_refresh_token_enc) {
    throw new Error('GBP not connected')
  }

  const accessToken = await getGBPAccessToken(decrypt(business.gbp_refresh_token_enc))
  const location = await resolveGBPLocation(accessToken)

  const { error } = await supabase
    .from('businesses')
    .update({
      gbp_account_id: location.accountId,
      gbp_location_id: location.locationId,
      gbp_location_name: location.locationName,
    })
    .eq('id', businessId)

  if (error) throw error

  return location
}
