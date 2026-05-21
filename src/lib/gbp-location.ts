export interface GBPLocationRef {
  accountId: string
  locationId: string
  locationName: string | null
}

export async function resolveGBPLocation(accessToken: string): Promise<GBPLocationRef> {
  const accountsRes = await fetch(
    'https://mybusinessaccountmanagement.googleapis.com/v1/accounts',
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )
  if (!accountsRes.ok) {
    throw new Error(`GBP accounts API: ${await accountsRes.text()}`)
  }

  const accountsData = await accountsRes.json() as { accounts?: { name: string }[] }
  const firstAccount = accountsData.accounts?.[0]
  if (!firstAccount?.name) {
    throw new Error('No Google Business accounts found for this Google user.')
  }

  const accountId = firstAccount.name.replace('accounts/', '')

  const locationsRes = await fetch(
    `https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations?readMask=name,title`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )
  if (!locationsRes.ok) {
    throw new Error(`GBP locations API: ${await locationsRes.text()}`)
  }

  const locationsData = await locationsRes.json() as { locations?: { name: string; title?: string }[] }
  const firstLocation = locationsData.locations?.[0]
  if (!firstLocation?.name) {
    throw new Error('No business locations found on this Google account.')
  }

  const locationId = firstLocation.name.split('/locations/')[1]

  return {
    accountId,
    locationId,
    locationName: firstLocation.title ?? null,
  }
}

export function gbpReviewsParent(accountId: string, locationId: string): string {
  return `accounts/${accountId}/locations/${locationId}`
}
