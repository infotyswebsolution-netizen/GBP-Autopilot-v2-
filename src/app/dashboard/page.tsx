import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import ProfilePicker from '@/components/dashboard/ProfilePicker'
import type { Business } from '@/types'

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: businesses } = await supabase
    .from('businesses')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at')

  if (!businesses || businesses.length === 0) {
    redirect('/dashboard/setup')
  }

  return <ProfilePicker businesses={businesses as Business[]} />
}
