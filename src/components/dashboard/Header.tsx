'use client'

import { useRouter } from 'next/navigation'
import { ChevronDown, Plus, User } from 'lucide-react'
import type { BusinessSummary } from '@/types'

interface HeaderProps {
  currentBusiness: BusinessSummary
  businesses: BusinessSummary[]
  userDisplayName: string | null
}

export default function Header({ currentBusiness, businesses, userDisplayName }: HeaderProps) {
  const router = useRouter()

  return (
    <header className="h-16 border-b border-gray-200 bg-white px-8 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <div className="relative group">
          <button className="flex items-center gap-3 px-3 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all font-medium text-sm">
            <div className="w-6 h-6 bg-gray-900 text-white rounded flex items-center justify-center text-[10px]">
              {currentBusiness.name.charAt(0).toUpperCase()}
            </div>
            {currentBusiness.name}
            <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
          </button>

          <div className="absolute top-full left-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all py-2 z-50">
            {businesses.map((biz) => (
              <button
                key={biz.id}
                onClick={() => router.push(`/dashboard/${biz.id}/overview`)}
                className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-3"
              >
                <div className="w-5 h-5 bg-gray-100 rounded flex items-center justify-center text-[8px]">
                  {biz.name.charAt(0).toUpperCase()}
                </div>
                {biz.name}
              </button>
            ))}
            <div className="border-t border-gray-100 mt-2 pt-2">
              <button
                onClick={() => router.push('/dashboard/setup')}
                className="w-full text-left px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 flex items-center gap-3"
              >
                <Plus className="w-4 h-4" />
                Add Business
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 text-sm">
        <div className="flex items-center gap-3 pl-2">
          <div className="text-right hidden sm:block">
            <p className="font-medium text-gray-900 leading-none mb-1">{userDisplayName ?? 'Owner'}</p>
            <p className="text-[10px] text-gray-400 font-mono tracking-widest uppercase">Owner</p>
          </div>
          <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
            <User className="w-5 h-5" />
          </div>
        </div>
      </div>
    </header>
  )
}
