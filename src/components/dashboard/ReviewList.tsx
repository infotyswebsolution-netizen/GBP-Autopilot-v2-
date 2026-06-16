'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Star,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Zap,
  ArrowRight,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { Business, Review } from '@/types'

interface ReviewListProps {
  business: Business
  initialReviews: Review[]
}

export default function ReviewList({ business, initialReviews }: ReviewListProps) {
  const router = useRouter()
  const [reviews] = useState<Review[]>(initialReviews)
  const [selectedReview, setSelectedReview] = useState<Review | null>(null)
  const [generating, setGenerating] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [draftReply, setDraftReply] = useState('')

  const replied = reviews.filter((r) => r.reply_status === 'replied').length
  const replyRate = reviews.length > 0 ? Math.round((replied / reviews.length) * 100) : 0

  const generateReply = async (review: Review) => {
    setGenerating(true)
    setSelectedReview(review)
    setDraftReply('')
    try {
      const res = await fetch('/api/ai/generate-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          rating: review.rating,
          reviewText: review.comment ?? '',
          reviewerName: review.reviewer_name,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.code === 'AI_NOT_CONFIGURED') {
          toast.error(data.error ?? 'Add NVIDIA_API_KEY in Vercel and redeploy.')
          return
        }
        if (data.error === 'AUTOPILOT_OFF') {
          toast.error('Autopilot is off. Enable it in Settings to use AI replies.')
          setSelectedReview(null)
          return
        }
        throw new Error(data.error ?? 'Failed to generate reply')
      }
      setDraftReply(data.content ?? '')
    } catch (err) {
      toast.error((err as Error).message)
      setSelectedReview(null)
    } finally {
      setGenerating(false)
    }
  }

  const publishReply = async () => {
    if (!selectedReview || !draftReply.trim()) return
    setPublishing(true)
    try {
      const res = await fetch('/api/gbp/publish-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          reviewId: selectedReview.id,
          replyText: draftReply.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed to publish reply')
      toast.success('Reply published to Google!')
      setSelectedReview(null)
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-black mb-1">Customer Reviews</h1>
          <p className="text-gray-500 text-sm">Monitor and respond to Google Business Profile reviews.</p>
        </div>
        {reviews.length > 0 && (
          <div className="px-4 py-2 bg-gray-100 rounded-xl text-xs font-bold text-gray-500 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            {replyRate}% Replied
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {reviews.length === 0 ? (
          <div className="lg:col-span-2 py-24 border-2 border-dashed border-gray-100 rounded-3xl text-center">
            <MessageSquare className="w-12 h-12 text-gray-200 mx-auto mb-4" />
            <h3 className="font-bold text-lg mb-1">No reviews synced yet</h3>
            <p className="text-gray-500 text-sm">
              Connect your Google account and sync reviews from the Settings page.
            </p>
          </div>
        ) : (
          reviews.map((review) => (
            <motion.div
              layout
              key={review.id}
              className="bg-white border border-gray-200 rounded-3xl p-6 hover:border-black transition-all group flex flex-col"
            >
              <div className="flex justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 font-bold uppercase text-xs">
                    {review.reviewer_name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm leading-none mb-1">{review.reviewer_name}</h4>
                    <p className="text-xs text-gray-400">Google Reviewer</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-3.5 h-3.5 ${s <= review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`}
                  />
                ))}
              </div>

              <p className="text-sm text-gray-600 mb-6 flex-1 italic">
                &ldquo;{review.comment ?? 'No review text'}&rdquo;
              </p>

              <div className="mt-auto pt-6 border-t border-gray-50 flex items-center justify-between">
                {review.reply_status === 'replied' ? (
                  <div className="flex items-center gap-2 text-green-600 text-xs font-bold bg-green-50 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Replied on Google
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-yellow-600 text-xs font-bold bg-yellow-50 px-3 py-1.5 rounded-full">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Pending Reply
                  </div>
                )}

                <button
                  onClick={() => generateReply(review)}
                  className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-gray-800 transition-all select-none active:scale-[0.98]"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {review.reply_status === 'replied' ? 'View / Edit' : 'Draft AI Reply'}
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      <AnimatePresence>
        {selectedReview && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[32px] w-full max-w-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-8 pb-0">
                <div className="flex items-start justify-between mb-8">
                  <div>
                    <span className="text-[10px] font-mono tracking-widest uppercase text-gray-400 mb-2 block">
                      Review Details
                    </span>
                    <h3 className="text-2xl font-bold">{selectedReview.reviewer_name}</h3>
                  </div>
                  <button
                    onClick={() => setSelectedReview(null)}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-2xl p-6 mb-8 italic text-gray-600 relative">
                  <span className="absolute -top-3 left-4 bg-white px-2 text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                    Review
                  </span>
                  &ldquo;{selectedReview.comment ?? 'No review text'}&rdquo;
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">
                      AI Draft Response
                    </label>
                    <button
                      onClick={() => generateReply(selectedReview)}
                      className="text-xs font-bold text-black flex items-center gap-1 hover:underline"
                    >
                      <Zap className="w-3 h-3" /> Regenerate
                    </button>
                  </div>
                  {generating ? (
                    <div className="h-40 bg-gray-50 rounded-2xl flex items-center justify-center border border-dashed border-gray-200">
                      <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : (
                    <textarea
                      value={draftReply}
                      onChange={(e) => setDraftReply(e.target.value)}
                      className="w-full h-40 bg-gray-50 border border-gray-200 rounded-2xl p-6 text-sm outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition-all resize-none"
                    />
                  )}
                </div>
              </div>

              <div className="p-8 pt-6 flex gap-3">
                <button
                  onClick={() => setSelectedReview(null)}
                  className="flex-1 py-4 text-sm font-bold text-gray-500 hover:text-black transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={publishReply}
                  disabled={publishing || generating || !draftReply.trim()}
                  className="flex-[2] py-4 bg-black text-white font-bold rounded-2xl hover:bg-gray-800 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                >
                  {publishing ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      Send Reply to Google
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
