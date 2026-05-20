'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutGrid, MessageSquare, Send, Key, Settings, LogOut, Zap } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  { id: 'posts', label: 'GBP Posts', icon: Send },
  { id: 'keywords', label: 'Keywords', icon: Key },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ businessId }: { businessId: string }) {
  const pathname = usePathname()
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  return (
    <aside className="w-64 border-r border-gray-200 bg-white flex flex-col hidden md:flex shrink-0">
      <div className="p-6">
        <div className="flex items-center gap-3 px-2 py-1 mb-8">
          <div className="p-1.5 bg-black rounded-lg">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Autopilot</span>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const href = `/dashboard/${businessId}/${item.id}`
            const active = pathname === href
            return (
              <Link
                key={item.id}
                href={href}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                  active ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-100'
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="mt-auto p-6 border-t border-gray-100">
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-50/50 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
