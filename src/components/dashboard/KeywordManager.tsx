'use client'

import { useState, type FormEvent } from 'react'
import { Key, Plus, Trash2, Search, TrendingUp, TrendingDown, BarChart2, Info } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import type { Business, SEOKeyword } from '@/types'

interface KeywordManagerProps {
  business: Business
  initialKeywords: SEOKeyword[]
}

export default function KeywordManager({ business, initialKeywords }: KeywordManagerProps) {
  const supabase = createClient()
  const [keywords, setKeywords] = useState<SEOKeyword[]>(initialKeywords)
  const [newKeyword, setNewKeyword] = useState('')
  const [adding, setAdding] = useState(false)

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    if (!newKeyword.trim()) return
    setAdding(true)
    try {
      const { data, error } = await supabase
        .from('seo_keywords')
        .insert({
          business_id: business.id,
          keyword: newKeyword.trim(),
          city: business.primary_city,
          status: 'active',
          priority: 3,
        })
        .select()
        .single()

      if (error) throw error
      setKeywords((prev) => [data as SEOKeyword, ...prev])
      setNewKeyword('')
      toast.success('Keyword added')
    } catch (err) {
      toast.error('Failed to add keyword: ' + (err as Error).message)
    } finally {
      setAdding(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('seo_keywords').delete().eq('id', id)
      if (error) throw error
      setKeywords((prev) => prev.filter((k) => k.id !== id))
      toast.success('Keyword removed')
    } catch (err) {
      toast.error('Failed to remove keyword: ' + (err as Error).message)
    }
  }

  const rankDisplay = (kw: SEOKeyword): string => {
    if (kw.current_rank == null) return 'Not tracked'
    return `#${kw.current_rank}`
  }

  const trend = (kw: SEOKeyword): number | null => {
    if (kw.current_rank == null || kw.previous_rank == null) return null
    return kw.previous_rank - kw.current_rank
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-black mb-1">Local SEO Keywords</h1>
          <p className="text-gray-500 text-sm">
            Target specific services and cities to dominate local search.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-black text-white rounded-xl text-sm font-medium flex items-center gap-2">
            <BarChart2 className="w-4 h-4" />
            Active: {keywords.filter((k) => k.status === 'active').length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-3xl p-8 sticky top-24">
            <h3 className="font-bold mb-6 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Target Keyword
            </h3>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Keyword / Phrase
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    placeholder="e.g. Siding Contractor Brantford"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-black transition-all text-sm"
                  />
                  <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                </div>
              </div>
              <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex gap-3 text-blue-700">
                <Info className="w-5 h-5 shrink-0" />
                <p className="text-xs leading-relaxed">
                  Focus on &ldquo;Service + City&rdquo; combinations for best results on Google Maps.
                </p>
              </div>
              <button
                type="submit"
                disabled={adding || !newKeyword.trim()}
                className="w-full py-4 bg-black text-white font-bold rounded-xl hover:bg-gray-800 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {adding ? 'Adding...' : 'Add Keyword'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-3xl overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    Target Keyword
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    Rank
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    Trend
                  </th>
                  <th className="px-6 py-4 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {keywords.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-24 text-center">
                      <Key className="w-10 h-10 text-gray-200 mx-auto mb-4" />
                      <p className="text-sm font-medium text-gray-400">
                        No target keywords added yet.
                      </p>
                    </td>
                  </tr>
                ) : (
                  keywords.map((kw) => {
                    const t = trend(kw)
                    return (
                      <tr key={kw.id} className="group hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <span className="font-bold text-gray-900">{kw.keyword}</span>
                          {kw.city && (
                            <span className="text-xs text-gray-400 ml-2">{kw.city}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 font-mono text-sm text-gray-600">
                          {rankDisplay(kw)}
                        </td>
                        <td className="px-6 py-4">
                          {t === null ? (
                            <span className="text-xs text-gray-400">—</span>
                          ) : t > 0 ? (
                            <div className="flex items-center gap-1 text-green-500 font-bold text-xs uppercase tracking-tighter">
                              <TrendingUp className="w-3.5 h-3.5" />
                              +{t}
                            </div>
                          ) : t < 0 ? (
                            <div className="flex items-center gap-1 text-red-500 font-bold text-xs uppercase tracking-tighter">
                              <TrendingDown className="w-3.5 h-3.5" />
                              {t}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDelete(kw.id)}
                            className="p-2 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
