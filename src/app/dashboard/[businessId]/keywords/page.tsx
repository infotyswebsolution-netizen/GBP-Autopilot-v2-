import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import KeywordManager from '@/components/dashboard/KeywordManager'
import type { Business, SEOKeyword } from '@/types'

export default async function KeywordsPage({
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

  const [{ data: business }, { data: keywords }] = await Promise.all([
    supabase
      .from('businesses')
      .select('id, name, primary_city')
      .eq('id', businessId)
      .eq('owner_id', user.id)
      .single(),
    supabase
      .from('seo_keywords')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false }),
  ])

  if (!business) redirect('/dashboard')

  return (
    <KeywordManager
      business={business as Business}
      initialKeywords={(keywords ?? []) as SEOKeyword[]}
    />
  )
}
