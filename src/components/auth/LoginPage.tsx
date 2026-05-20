'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { motion } from 'framer-motion'
import { ShieldCheck, ArrowRight, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const handleLogin = async () => {
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { access_type: 'offline', prompt: 'consent' },
        },
      })
      if (error) throw error
    } catch (err) {
      toast.error('Failed to sign in. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-4 selection:bg-black selection:text-white">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md text-center"
      >
        <div className="inline-flex items-center justify-center p-3 bg-black rounded-2xl mb-8">
          <ShieldCheck className="w-8 h-8 text-white" />
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-black mb-4">GBP Autopilot</h1>
        <p className="text-lg text-gray-500 mb-12">
          SEO-focused automation for local contractors.
          <br />
          Keep your Business Profile active on autopilot.
        </p>

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-3 px-8 py-4 bg-black text-white font-medium rounded-xl hover:bg-gray-900 transition-all active:scale-[0.98] group disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              Sign in with Google
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>

        <p className="mt-8 text-sm text-gray-400">Managed by Ty&apos;s Web Solutions &amp; AI Studio</p>
      </motion.div>
    </div>
  )
}
