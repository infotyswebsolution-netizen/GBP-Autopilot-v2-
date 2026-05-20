'use client'

import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Zap, Plus, CheckCircle2, AlertCircle, MapPin } from 'lucide-react'
import type { Business } from '@/types'

export default function ProfilePicker({ businesses }: { businesses: Business[] }) {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl"
      >
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center p-3 bg-black rounded-2xl mb-6">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-black mb-2">Your Businesses</h1>
          <p className="text-gray-500">Select a profile to manage or add a new one.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {businesses.map((business, i) => (
            <motion.button
              key={business.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => router.push(`/dashboard/${business.id}/overview`)}
              className="bg-white border border-gray-200 rounded-2xl p-6 text-left hover:border-black hover:shadow-lg transition-all group"
            >
              <div className="w-12 h-12 bg-gray-900 text-white rounded-xl flex items-center justify-center text-lg font-bold mb-4">
                {business.name.charAt(0).toUpperCase()}
              </div>

              <h3 className="font-bold text-black mb-1 group-hover:underline underline-offset-2">
                {business.name}
              </h3>

              {business.primary_city && (
                <p className="text-sm text-gray-500 flex items-center gap-1 mb-3">
                  <MapPin className="w-3 h-3" />
                  {business.primary_city}, {business.province}
                </p>
              )}

              <div className="flex flex-wrap gap-2 mt-auto">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    business.autopilot_enabled
                      ? 'bg-black text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  <Zap className="w-2.5 h-2.5" />
                  {business.autopilot_enabled ? 'Autopilot On' : 'Paused'}
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    business.gbp_connected
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-50 text-yellow-600'
                  }`}
                >
                  {business.gbp_connected ? (
                    <>
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      GBP Linked
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-2.5 h-2.5" />
                      Not Linked
                    </>
                  )}
                </span>
              </div>
            </motion.button>
          ))}

          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: businesses.length * 0.05 }}
            onClick={() => router.push('/dashboard/setup')}
            className="border-2 border-dashed border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 text-gray-400 hover:border-black hover:text-black transition-all min-h-[180px]"
          >
            <Plus className="w-8 h-8" />
            <span className="font-medium text-sm">Add Business</span>
          </motion.button>
        </div>
      </motion.div>
    </div>
  )
}
