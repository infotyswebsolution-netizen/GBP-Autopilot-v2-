'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Building2, Globe, MapPin, Zap, ArrowRight, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

export default function BusinessSetup() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState(1)
  const [businessId, setBusinessId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    website_url: '',
    primary_city: 'Brantford',
    province: 'Ontario',
    risk_mode: 'balanced' as 'balanced' | 'full_autopilot',
  })

  // Step 1: create business row
  const handleStep1 = async () => {
    if (!formData.name.trim()) return
    setLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { data, error } = await supabase
        .from('businesses')
        .insert({
          owner_id: user.id,
          name: formData.name.trim(),
          website_url: formData.website_url || null,
          primary_city: formData.primary_city,
          province: formData.province,
          country: 'Canada',
          autopilot_enabled: false,
          risk_mode: formData.risk_mode,
        })
        .select('id')
        .single()

      if (error) throw error
      setBusinessId(data.id)
      setStep(2)
    } catch (err) {
      toast.error('Failed to create business: ' + (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleConnectGBP = () => {
    if (!businessId) return
    const popup = window.open(
      `/api/gbp/auth-url?businessId=${businessId}`,
      'gbp_oauth',
      'width=600,height=700,left=300,top=100'
    )
    if (!popup) {
      toast.error('Popup blocked. Please allow popups and try again.')
      return
    }
    const listener = (event: MessageEvent) => {
      if (event.data?.type === 'GBP_AUTH_SUCCESS') {
        toast.success('Google Business Profile connected!')
        window.removeEventListener('message', listener)
      }
    }
    window.addEventListener('message', listener)
  }

  // Step 3: update risk mode + enable
  const handleFinish = async () => {
    if (!businessId) return
    setLoading(true)
    try {
      const { error } = await supabase
        .from('businesses')
        .update({ risk_mode: formData.risk_mode })
        .eq('id', businessId)

      if (error) throw error
      toast.success('Business configured!')
      router.push(`/dashboard/${businessId}/overview`)
    } catch (err) {
      toast.error('Failed to save settings: ' + (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl"
      >
        <div className="mb-12">
          <div className="flex gap-2 mb-6">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded-full ${s <= step ? 'bg-black' : 'bg-gray-100'}`}
              />
            ))}
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Configure Autopilot</h1>
          <p className="text-gray-500">
            Step {step} of 3:{' '}
            {step === 1 ? 'Business Details' : step === 2 ? 'Google Connection' : 'Automation Rules'}
          </p>
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <div className="grid gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-gray-400" />
                  Business Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Apex Windows & Exteriors"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Globe className="w-4 h-4 text-gray-400" />
                  Website URL
                </label>
                <input
                  type="url"
                  value={formData.website_url}
                  onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  placeholder="https://example.ca"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    Primary City
                  </label>
                  <input
                    type="text"
                    value={formData.primary_city}
                    onChange={(e) => setFormData({ ...formData, primary_city: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    Province
                  </label>
                  <input
                    type="text"
                    value={formData.province}
                    onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                  />
                </div>
              </div>
            </div>
            <button
              onClick={handleStep1}
              disabled={!formData.name.trim() || loading}
              className="w-full py-4 bg-black text-white font-medium rounded-xl hover:bg-gray-900 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed group flex items-center justify-center gap-2"
            >
              {loading ? 'Creating...' : 'Continue to Google Connection'}
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8">
            <div className="p-8 border-2 border-dashed border-gray-200 rounded-3xl text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-400 text-2xl font-bold">
                G
              </div>
              <h3 className="text-xl font-bold mb-2">Connect Google Business Profile</h3>
              <p className="text-gray-500 mb-8 max-w-sm mx-auto">
                Autopilot needs permission to fetch reviews and publish posts to your business profile.
              </p>
              <button
                onClick={handleConnectGBP}
                className="inline-flex items-center gap-3 px-8 py-3 bg-white border border-gray-200 rounded-xl font-medium hover:bg-gray-50 transition-all active:scale-[0.98]"
              >
                Connect Google Account
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <button
                onClick={() => setStep(1)}
                className="py-3 px-6 text-gray-500 font-medium hover:text-black transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="py-4 bg-black text-white font-medium rounded-xl hover:bg-gray-900 transition-all active:scale-[0.98] group flex items-center justify-center gap-2"
              >
                Next Step
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-4">
              <button
                onClick={() => setFormData({ ...formData, risk_mode: 'balanced' })}
                className={`w-full p-6 border-2 rounded-2xl text-left transition-all relative ${
                  formData.risk_mode === 'balanced'
                    ? 'border-black bg-gray-50 ring-4 ring-black/5'
                    : 'border-gray-100 hover:border-gray-200'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <ShieldCheck
                    className={`w-5 h-5 ${formData.risk_mode === 'balanced' ? 'text-black' : 'text-gray-400'}`}
                  />
                  <span className="font-bold">Balanced Mode</span>
                </div>
                <p className="text-sm text-gray-500">
                  Auto-post safe content, hold risky items for manual approval.
                </p>
                {formData.risk_mode === 'balanced' && (
                  <div className="absolute top-4 right-4 w-4 h-4 bg-black rounded-full" />
                )}
              </button>

              <button
                onClick={() => setFormData({ ...formData, risk_mode: 'full_autopilot' })}
                className={`w-full p-6 border-2 rounded-2xl text-left transition-all relative ${
                  formData.risk_mode === 'full_autopilot'
                    ? 'border-black bg-gray-50 ring-4 ring-black/5'
                    : 'border-gray-100 hover:border-gray-200'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <Zap
                    className={`w-5 h-5 ${formData.risk_mode === 'full_autopilot' ? 'text-black' : 'text-gray-400'}`}
                  />
                  <span className="font-bold">Full Autopilot</span>
                </div>
                <p className="text-sm text-gray-500">
                  Auto-publish everything. Recommended for maximal SEO velocity.
                </p>
                {formData.risk_mode === 'full_autopilot' && (
                  <div className="absolute top-4 right-4 w-4 h-4 bg-black rounded-full" />
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-6">
              <button
                onClick={() => setStep(2)}
                className="py-3 px-6 text-gray-500 font-medium hover:text-black transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleFinish}
                disabled={loading}
                className="py-4 bg-black text-white font-bold rounded-xl hover:bg-gray-900 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? 'Launching...' : 'Launch Autopilot'}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
