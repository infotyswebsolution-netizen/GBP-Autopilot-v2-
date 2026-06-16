import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { generateAIContent } from '@/lib/ai'
import { aiNotConfiguredResponse, isAIConfigError } from '@/lib/ai-errors'

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { businessId, rating, reviewText, reviewerName } = await request.json()

  const { data: business } = await supabase
    .from('businesses')
    .select('autopilot_enabled, name, primary_city, province')
    .eq('id', businessId)
    .eq('owner_id', user.id)
    .single()

  if (!business?.autopilot_enabled) {
    return NextResponse.json({ error: 'AUTOPILOT_OFF' }, { status: 403 })
  }

  const prompt = `You are writing on behalf of ${business.name}, a local business in ${business.primary_city}, ${business.province}, Canada.
Write a professional Google review reply for a ${rating}-star review from ${reviewerName}.
Review: "${reviewText}"
Rules: Friendly, warm, never defensive. 1-3 stars: apologize once, invite private contact.
4-5 stars: thank genuinely, reference specifics. Max 450 chars. No hashtags. No emojis.
Never say "We value your feedback." Sound like a real local owner.`

  try {
    const text = await generateAIContent(prompt, { maxTokens: 768 })
    return NextResponse.json({ content: text })
  } catch (error) {
    if (isAIConfigError(error)) return aiNotConfiguredResponse()
    console.error('NVIDIA generate-reply error:', error)
    return NextResponse.json({ error: 'Failed to generate reply' }, { status: 500 })
  }
}
