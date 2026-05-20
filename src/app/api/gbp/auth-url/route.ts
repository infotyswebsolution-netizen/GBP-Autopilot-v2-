import { getGBPAuthUrl } from '@/lib/gbp'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const businessId = searchParams.get('businessId')

  if (!businessId) {
    return NextResponse.redirect(getGBPAuthUrl('missing'))
  }

  const url = getGBPAuthUrl(businessId)
  return NextResponse.redirect(url)
}
