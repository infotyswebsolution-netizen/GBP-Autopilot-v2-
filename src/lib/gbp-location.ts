export interface GBPLocationRef {
  accountId: string
  locationId: string
  locationName: string | null
}

/** Resolves the first GBP account + location using legacy v4 API (no special API enablement needed) */
export async function resolveGBPLocation(accessToken: string): Promise<GBPLocationRef> {
  // Use legacy v4 API — works with business.manage scope without enabling new APIs
  const accountsRes = await fetch(
    'https://mybusiness.googleapis.com/v4/accounts',
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )

  if (!accountsRes.ok) {
    throw new Error(`GBP accounts API: ${await accountsRes.text()}`)
  }

  const accountsData = await accountsRes.json() as { accounts?: { name: string; accountName?: string }[] }
  const firstAccount = accountsData.accounts?.[0]
  if (!firstAccount?.name) {
    throw new Error('No Google Business accounts found. Make sure you are logged in with the correct Google account.')
  }

  // name is like "accounts/123456789"
  const accountId = firstAccount.name.replace('accounts/', '')

  const locationsRes = await fetch(
    `https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations?readMask=name,locationName`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )

  if (!locationsRes.ok) {
    throw new Error(`GBP locations API: ${await locationsRes.text()}`)
  }

  const locationsData = await locationsRes.json() as { locations?: { name: string; locationName?: string }[] }
  const firstLocation = locationsData.locations?.[0]
  if (!firstLocation?.name) {
    throw new Error('No business locations found on this Google account.')
  }

  // name is like "accounts/123/locations/456"
  const locationId = firstLocation.name.split('/locations/')[1]

  return {
    accountId,
    locationId,
    locationName: firstLocation.locationName ?? null,
  }
}

export function gbpReviewsParent(accountId: string, locationId: string): string {
  return `accounts/${accountId}/locations/${locationId}`
}
