'use client'

import { Zap, MessageSquare, TrendingUp, Clock, ArrowUpRight } from 'lucide-react'
import type { Business, ActivityLog } from '@/types'

interface Stats {
  totalReviews: number
  pendingReplies: number
  avgRating: string | null
  totalPosts: number
}

function activityLabel(action: string, details: Record<string, unknown>): string {
  switch (action) {
    case 'review_replied': return 'Replied to review'
    case 'post_published': return 'GBP Post published'
    case 'reviews_synced': return `Synced ${details.count ?? ''} reviews`
    case 'keyword_added': return `Keyword added: ${details.keyword ?? ''}`
    default: return action.replace(/_/g, ' ')
  }
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function Overview({
  business,
  stats,
  activity,
}: {
  business: Business
  stats: Stats
  activity: ActivityLog[]
}) {
  const cards = [
    {
      label: 'Total Reviews',
      value: String(stats.totalReviews),
      icon: MessageSquare,
      bg: 'bg-blue-50',
      color: 'text-blue-500',
    },
    {
      label: 'Pending Replies',
      value: String(stats.pendingReplies),
      icon: Clock,
      bg: 'bg-yellow-50',
      color: 'text-yellow-500',
    },
    {
      label: 'Avg Rating',
      value: stats.avgRating ?? '—',
      icon: TrendingUp,
      bg: 'bg-green-50',
      color: 'text-green-500',
    },
    {
      label: 'Posts Published',
      value: String(stats.totalPosts),
      icon: Zap,
      bg: 'bg-purple-50',
      color: 'text-purple-500',
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-black mb-1">
            Welcome back, {business.name}!
          </h1>
          <p className="text-gray-500 text-sm">
            {business.autopilot_enabled
              ? `Autopilot is active and optimizing for ${business.primary_city}.`
              : 'Autopilot is paused. Enable it in Settings.'}
          </p>
        </div>
        <div
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${
            business.autopilot_enabled ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'
          }`}
        >
          <Zap className="w-4 h-4" />
          {business.autopilot_enabled ? 'Autopilot Active' : 'Autopilot Paused'}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((stat) => (
          <div
            key={stat.label}
            className="bg-white border border-gray-200 p-6 rounded-2xl group hover:border-black transition-all"
          >
            <div
              className={`w-10 h-10 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
            >
              <stat.icon className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-gray-500 mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-black">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-3xl p-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-lg font-bold">Recent Activity</h2>
        </div>

        {activity.length === 0 ? (
          <div className="py-12 text-center">
            <Clock className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-sm text-gray-400 font-medium">No activity yet.</p>
            <p className="text-xs text-gray-400 mt-1">
              Activity will appear here as Autopilot works.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {activity.map((item, i) => (
              <div key={item.id} className="flex gap-4 group">
                <div className="relative">
                  <div
                    className={`w-2.5 h-2.5 rounded-full mt-1.5 ${i === 0 ? 'bg-black' : 'bg-gray-200'} z-10 relative`}
                  />
                  {i !== activity.length - 1 && (
                    <div className="absolute top-4 left-1 w-0.5 h-full bg-gray-100" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900 leading-none mb-1">
                    {activityLabel(item.action, item.details)}
                  </p>
                  <p className="text-xs text-gray-400 font-medium">{timeAgo(item.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
