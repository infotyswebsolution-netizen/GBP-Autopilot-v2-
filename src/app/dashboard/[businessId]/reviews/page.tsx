import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import ReviewList from '@/components/dashboard/ReviewList'
import type { Business, Review } from '@/types'

export default async function ReviewsPage({
  params,
}: {
  params: Promise<{ businessId: string }>
}) {
  const { businessId } = await params
  const supabase = await createServerSupabaseClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: business }, { data: reviews }] = await Promise.all([
    supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .eq('owner_id', user.id)
      .single(),
    supabase
      .from('reviews')
      .select('*')
      .eq('business_id', businessId)
      .order('reviewed_at', { ascending: false }),
  ])

  if (!business) redirect('/dashboard')

  return (
    <ReviewList
      business={business as Business}
      initialReviews={(reviews ?? []) as Review[]}
    />
  )
}
