import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import PostCreator from '@/components/dashboard/PostCreator'
import type { Business, ContentItem } from '@/types'

export default async function PostsPage({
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

  const [{ data: business }, { data: drafts }] = await Promise.all([
    supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .eq('owner_id', user.id)
      .single(),
    supabase
      .from('content_items')
      .select('*')
      .eq('business_id', businessId)
      .eq('type', 'gbp_post')
      .in('status', ['draft', 'approved'])
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  if (!business) redirect('/dashboard')

  return (
    <PostCreator
      business={business as Business}
      initialDrafts={(drafts ?? []) as ContentItem[]}
    />
  )
}
