import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Sidebar from '@/components/dashboard/Sidebar'
import Header from '@/components/dashboard/Header'

export default async function BusinessLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ businessId: string }>
}) {
  const { businessId } = await params
  const supabase = await createServerSupabaseClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const [{ data: business }, { data: businesses }, { data: profile }] = await Promise.all([
    supabase
      .from('businesses')
      .select('id, name')
      .eq('id', businessId)
      .eq('owner_id', user.id)
      .single(),
    supabase
      .from('businesses')
      .select('id, name')
      .eq('owner_id', user.id)
      .order('created_at'),
    supabase.from('profiles').select('display_name').eq('id', user.id).single(),
  ])

  if (!business) redirect('/dashboard')

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar businessId={businessId} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header
          currentBusiness={business}
          businesses={businesses ?? []}
          userDisplayName={profile?.display_name ?? user.email ?? null}
        />
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </div>
    </div>
  )
}
