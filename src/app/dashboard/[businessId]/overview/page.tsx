import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import OverviewClient from '@/components/dashboard/Overview'
import type { Business, ActivityLog } from '@/types'

export default async function OverviewPage({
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

  const [
    { data: business },
    { count: totalReviews },
    { count: pendingReplies },
    { data: ratingRows },
    { count: totalPosts },
    { data: activity },
  ] = await Promise.all([
    supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .eq('owner_id', user.id)
      .single(),
    supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', businessId),
    supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', businessId)
      .eq('reply_status', 'pending'),
    supabase.from('reviews').select('rating').eq('business_id', businessId),
    supabase
      .from('content_items')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', businessId)
      .eq('status', 'published'),
    supabase
      .from('activity_log')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .limit(8),
  ])

  if (!business) redirect('/dashboard')

  const avgRating =
    ratingRows && ratingRows.length > 0
      ? (ratingRows.reduce((s, r) => s + r.rating, 0) / ratingRows.length).toFixed(1)
      : null

  return (
    <OverviewClient
      business={business as Business}
      stats={{
        totalReviews: totalReviews ?? 0,
        pendingReplies: pendingReplies ?? 0,
        avgRating,
        totalPosts: totalPosts ?? 0,
      }}
      activity={(activity ?? []) as ActivityLog[]}
    />
  )
}
