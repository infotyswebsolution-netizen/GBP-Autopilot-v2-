'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Calendar, Zap, Target, Sparkles, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Business, ContentItem } from '@/types'

const DEFAULT_SERVICES = [
  'Window Replacement',
  'Vinyl Siding',
  'Exterior Renovation',
  'Soffit & Fascia',
]

const FOCUS_TOPICS = ['Local Experts', 'Free Quote', 'Energy Savings', 'Before/After']
const CTA_OPTIONS = ['Learn More', 'Call Now', 'Book Online', 'Get Quote']

interface PostCreatorProps {
  business: Business
  initialDrafts: ContentItem[]
}

export default function PostCreator({ business, initialDrafts }: PostCreatorProps) {
  const router = useRouter()
  const services = business.services
    ? business.services.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_SERVICES

  const [loading, setLoading] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [selectedCta, setSelectedCta] = useState('Learn More')
  const [formData, setFormData] = useState({
    service: services[0] ?? 'General Service',
    topics: ['Local Experts'],
    content: '',
    scheduledFor: '',
  })

  const generatePost = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/ai/generate-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          service: formData.service,
          topics: formData.topics,
          city: business.primary_city,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.code === 'AI_NOT_CONFIGURED') {
          toast.error(data.error ?? 'Add NVIDIA_API_KEY in Vercel and redeploy.')
          return
        }
        if (data.error === 'AUTOPILOT_OFF') {
          toast.error('Autopilot is off. Enable it in Settings for AI drafts.')
          return
        }
        throw new Error(data.error ?? 'Failed to generate post')
      }
      setFormData((prev) => ({ ...prev, content: data.content ?? '' }))
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const saveDraft = async () => {
    if (!formData.content.trim()) return
    setPublishing(true)
    try {
      const res = await fetch('/api/gbp/publish-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          body: formData.content.trim(),
          ctaType: selectedCta,
          scheduledFor: formData.scheduledFor || null,
          publish: false,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed to save draft')
      toast.success('Draft saved!')
      setFormData((prev) => ({ ...prev, content: '' }))
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setPublishing(false)
    }
  }

  const publishPost = async () => {
    if (!formData.content.trim()) return
    setPublishing(true)
    try {
      const res = await fetch('/api/gbp/publish-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          body: formData.content.trim(),
          ctaType: selectedCta,
          scheduledFor: null,
          publish: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.error === 'AUTOPILOT_OFF') {
          toast.error('Autopilot is off. Enable it in Settings.')
          return
        }
        throw new Error(data.error ?? 'Failed to publish post')
      }
      toast.success('Post published to Google Business Profile!')
      setFormData((prev) => ({ ...prev, content: '' }))
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setPublishing(false)
    }
  }

  const toggleTopic = (topic: string) => {
    setFormData((prev) => ({
      ...prev,
      topics: prev.topics.includes(topic)
        ? prev.topics.filter((t) => t !== topic)
        : [...prev.topics, topic],
    }))
  }

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-black mb-1">GBP Content Builder</h1>
          <p className="text-gray-500 text-sm">
            Create SEO-optimized posts for your Google Business Profile.
          </p>
        </div>
        {initialDrafts.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-xl text-sm font-medium">
            <Calendar className="w-4 h-4" />
            {initialDrafts.length} draft{initialDrafts.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white border border-gray-200 rounded-3xl p-8 space-y-6">
            <h3 className="font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-yellow-500" />
              Build with AI
            </h3>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Target Service
                </label>
                <select
                  value={formData.service}
                  onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-black transition-all text-sm"
                >
                  {services.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Focus Topics
                </label>
                <div className="flex flex-wrap gap-2">
                  {FOCUS_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      onClick={() => toggleTopic(topic)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        formData.topics.includes(topic)
                          ? 'bg-black text-white'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={generatePost}
              disabled={loading}
              className="w-full py-4 bg-black text-white font-bold rounded-xl hover:bg-gray-900 transition-all flex items-center justify-center gap-2 group"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Zap className="w-4 h-4 fill-white" />
              )}
              Generate Draft
            </button>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            {formData.content ? (
              <motion.div
                key="editor"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white border border-gray-200 rounded-3xl p-8"
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-yellow-50 text-yellow-600 rounded-lg">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold">AI Generated Draft</h3>
                      <p className="text-xs text-gray-400 uppercase tracking-widest font-mono">
                        Optimized for {business.primary_city}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    className="w-full h-64 bg-gray-50 border border-gray-200 rounded-2xl p-6 text-base leading-relaxed outline-none focus:ring-4 focus:ring-black/5 focus:border-black transition-all resize-none"
                  />
                  <div className="absolute bottom-4 right-4 text-[10px] font-mono text-gray-400 bg-white px-2 py-1 rounded border border-gray-100 uppercase">
                    {formData.content.length} / 1500
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-4">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block">
                      Call to Action
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {CTA_OPTIONS.map((cta) => (
                        <button
                          key={cta}
                          onClick={() => setSelectedCta(cta)}
                          className={`px-3 py-2 border rounded-lg text-xs font-medium transition-all ${
                            selectedCta === cta
                              ? 'border-black bg-black text-white'
                              : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          {cta}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block">
                      Schedule (optional)
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.scheduledFor}
                      onChange={(e) => setFormData({ ...formData, scheduledFor: e.target.value })}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs outline-none focus:border-black"
                    />
                  </div>
                </div>

                <div className="mt-12 flex gap-4">
                  <button
                    onClick={saveDraft}
                    disabled={publishing}
                    className="flex-1 py-4 border border-gray-200 rounded-2xl font-bold text-gray-500 hover:text-black hover:bg-gray-50 transition-all disabled:opacity-50"
                  >
                    Save as Draft
                  </button>
                  <button
                    onClick={publishPost}
                    disabled={publishing}
                    className="flex-[2] py-4 bg-black text-white font-bold rounded-2xl hover:bg-gray-900 transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50"
                  >
                    {publishing ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Review &amp; Publish
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                className="h-full min-h-[500px] border-2 border-dashed border-gray-100 rounded-[32px] flex flex-col items-center justify-center text-center p-8"
              >
                <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mb-6 text-gray-400">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">No post draft yet</h3>
                <p className="text-gray-400 max-w-sm text-sm">
                  Use the builder on the left to generate an AI-optimized Google Business Profile post.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
