'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Shield, RefreshCw, Trash2, Save, ExternalLink, CheckCircle2, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import type { Business } from '@/types'

export default function Settings({ business }: { business: Business }) {
  const router = useRouter()
  const supabase = createClient()

  const [formData, setFormData] = useState({
    name: business.name,
    website_url: business.website_url ?? '',
    autopilot_enabled: business.autopilot_enabled,
    risk_mode: business.risk_mode,
    gbp_account_id: business.gbp_account_id ?? '',
    gbp_location_id: business.gbp_location_id ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [gbpConnected, setGbpConnected] = useState(business.gbp_connected)

  const handleSave = async () => {
    setSaving(true)
    try {
      const { error } = await supabase
        .from('businesses')
        .update({
          name: formData.name,
          website_url: formData.website_url || null,
          autopilot_enabled: formData.autopilot_enabled,
          risk_mode: formData.risk_mode,
          gbp_account_id: formData.gbp_account_id || null,
          gbp_location_id: formData.gbp_location_id || null,
        })
        .eq('id', business.id)

      if (error) throw error
      toast.success('Settings saved')
      router.refresh()
    } catch (err) {
      toast.error('Failed to save: ' + (err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleConnectGBP = () => {
    const popup = window.open(
      `/api/gbp/auth-url?businessId=${business.id}`,
      'gbp_oauth',
      'width=600,height=700,left=300,top=100'
    )
    if (!popup) {
      toast.error('Popup blocked. Allow popups and try again.')
      return
    }
    const listener = async (event: MessageEvent) => {
      if (event.data?.type === 'GBP_AUTH_SUCCESS') {
        toast.success('Google Business Profile connected!')
        setGbpConnected(true)
        window.removeEventListener('message', listener)
        router.refresh()
      }
    }
    window.addEventListener('message', listener)
  }

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect Google? Autopilot will stop working.')) return
    try {
      const { error } = await supabase
        .from('businesses')
        .update({ gbp_connected: false, gbp_refresh_token_enc: null })
        .eq('id', business.id)
      if (error) throw error
      setGbpConnected(false)
      toast.success('Google account disconnected')
    } catch (err) {
      toast.error('Failed to disconnect: ' + (err as Error).message)
    }
  }

  const handleSyncReviews = async () => {
    setSyncing(true)
    try {
      const res = await fetch('/api/gbp/sync-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId: business.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(
          typeof data.error === 'string' ? data.error : 'Sync failed'
        )
      }
      toast.success(`Synced ${data.count ?? 0} reviews`)
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSyncing(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this business profile? This cannot be undone.')) return
    try {
      const { error } = await supabase.from('businesses').delete().eq('id', business.id)
      if (error) throw error
      toast.success('Business deleted')
      router.push('/dashboard')
    } catch (err) {
      toast.error('Failed to delete: ' + (err as Error).message)
    }
  }

  return (
    <div className="max-w-4xl space-y-12 pb-20">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-black mb-1">Business Settings</h1>
        <p className="text-gray-500 text-sm">Manage profile details and automation preferences.</p>
      </div>

      <div className="space-y-8">
        {/* Google Connection */}
        <section className="bg-white border border-gray-200 rounded-[32px] overflow-hidden">
          <div className="p-8 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-lg leading-none mb-2">Google Connection</h2>
              <p className="text-xs text-gray-400 font-medium">
                Link your Google Business Profile to enable automation.
              </p>
            </div>
            <div
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest ${
                gbpConnected ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {gbpConnected ? 'Connected' : 'Not Linked'}
            </div>
          </div>
          <div className="p-8">
            {gbpConnected ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-6 bg-green-50/50 border border-green-100 rounded-2xl">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-green-100 rounded-xl">
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <p className="font-bold text-green-900">Account Linked</p>
                      <p className="text-xs text-green-700">
                        {business.gbp_location_name
                          ? `Location: ${business.gbp_location_name}`
                          : 'Autopilot has access to manage your business profile.'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleDisconnect}
                    className="px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 rounded-xl transition-all flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Disconnect
                  </button>
                </div>
                <button
                  onClick={handleSyncReviews}
                  disabled={syncing}
                  className="flex items-center gap-2 px-6 py-3 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Syncing...' : 'Sync Reviews Now'}
                </button>

                <div className="pt-2 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400">GBP Location IDs</p>
                  <p className="text-xs text-gray-400">Find these in your Google Business Profile URL: business.google.com/dashboard/l/<strong>LOCATION_ID</strong></p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Account ID</label>
                      <input
                        value={formData.gbp_account_id}
                        onChange={(e) => setFormData({ ...formData, gbp_account_id: e.target.value })}
                        placeholder="e.g. 123456789"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-black transition-all text-sm font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Location ID</label>
                      <input
                        value={formData.gbp_location_id}
                        onChange={(e) => setFormData({ ...formData, gbp_location_id: e.target.value })}
                        placeholder="e.g. 987654321"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-black transition-all text-sm font-medium"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center p-10 border-2 border-dashed border-gray-100 rounded-3xl">
                <p className="text-gray-500 mb-6 text-sm">
                  Connect your Google account to fetch reviews and auto-publish content.
                </p>
                <button
                  onClick={handleConnectGBP}
                  className="px-8 py-3 bg-black text-white font-bold rounded-xl hover:bg-gray-800 transition-all active:scale-[0.95] flex items-center gap-2 mx-auto"
                >
                  Connect Google Business
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Automation Preferences */}
        <section className="bg-white border border-gray-200 rounded-[32px] overflow-hidden">
          <div className="p-8 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-lg leading-none mb-2">Automation Preferences</h2>
              <p className="text-xs text-gray-400 font-medium">
                Control how NVIDIA AI interacts with your profile.
              </p>
            </div>
            <div
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest ${
                formData.autopilot_enabled ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {formData.autopilot_enabled ? 'Active' : 'Paused'}
            </div>
          </div>
          <div className="p-8 space-y-8">
            <div className="flex items-center justify-between p-6 bg-gray-50 rounded-2xl border border-gray-100">
              <div className="space-y-1">
                <p className="font-bold text-black">Autopilot Status</p>
                <p className="text-xs text-gray-400">
                  When enabled, AI can draft review replies and posts (requires NVIDIA API key).
                </p>
              </div>
              <button
                onClick={() =>
                  setFormData({ ...formData, autopilot_enabled: !formData.autopilot_enabled })
                }
                className={`w-14 h-8 rounded-full transition-all relative p-1 ${
                  formData.autopilot_enabled ? 'bg-black' : 'bg-gray-200'
                }`}
              >
                <div
                  className={`w-6 h-6 bg-white rounded-full transition-all shadow-sm ${
                    formData.autopilot_enabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                Automation Risk Mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={() => setFormData({ ...formData, risk_mode: 'balanced' })}
                  className={`p-6 border-2 rounded-2xl text-left transition-all ${
                    formData.risk_mode === 'balanced'
                      ? 'border-black bg-black/5 ring-4 ring-black/5'
                      : 'border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <p className="font-bold text-sm mb-1 uppercase tracking-tight">Balanced</p>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Auto-draft content, manual approval for high-impact changes.
                  </p>
                </button>
                <button
                  onClick={() => setFormData({ ...formData, risk_mode: 'full_autopilot' })}
                  className={`p-6 border-2 rounded-2xl text-left transition-all ${
                    formData.risk_mode === 'full_autopilot'
                      ? 'border-black bg-black/5 ring-4 ring-black/5'
                      : 'border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <p className="font-bold text-sm mb-1 uppercase tracking-tight">Aggressive</p>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Auto-publish most content to maximize local SEO velocity.
                  </p>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Profile Information */}
        <section className="bg-white border border-gray-200 rounded-[32px] overflow-hidden">
          <div className="p-8 border-b border-gray-100">
            <h2 className="font-bold text-lg leading-none mb-2">Profile Information</h2>
            <p className="text-xs text-gray-400 font-medium">Verify your business details are correct.</p>
          </div>
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Business Name
                </label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-black transition-all text-sm font-medium"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Website URL
                </label>
                <input
                  value={formData.website_url}
                  onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-black transition-all text-sm font-medium"
                />
              </div>
            </div>

            <div className="p-6 bg-yellow-50 border border-yellow-100 rounded-2xl flex gap-4">
              <Shield className="w-6 h-6 text-yellow-600 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-yellow-800 leading-none">NAP Consistency</p>
                <p className="text-xs text-yellow-700 leading-relaxed">
                  Ensure your business name and website match what is displayed on your website for
                  local SEO consistency.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-4">
          <button
            onClick={handleDelete}
            className="text-sm font-bold text-red-500 flex items-center gap-2 hover:bg-red-50 px-4 py-2 rounded-xl transition-all"
          >
            <Trash2 className="w-4 h-4" />
            Delete Business Profile
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full sm:w-auto px-12 py-4 bg-black text-white font-bold rounded-2xl hover:bg-gray-800 transition-all active:scale-[0.95] flex items-center justify-center gap-2"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}
