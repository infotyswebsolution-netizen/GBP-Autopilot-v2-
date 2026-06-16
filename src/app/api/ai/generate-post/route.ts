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

  const { businessId, service, topics, city } = await request.json()

  const { data: business } = await supabase
    .from('businesses')
    .select('autopilot_enabled, name, primary_city, province')
    .eq('id', businessId)
    .eq('owner_id', user.id)
    .single()

  if (!business?.autopilot_enabled) {
    return NextResponse.json({ error: 'AUTOPILOT_OFF' }, { status: 403 })
  }

  const targetCity = city ?? business.primary_city
  const prompt = `Expert local SEO copywriter for ${business.name} in ${targetCity}, ${business.province}, Canada.
Write a Google Business Profile post about ${service}. Topics: ${Array.isArray(topics) ? topics.join(', ') : topics}.
Rules: Professional local tone. Max 1500 chars. One clear CTA at end.
No hashtags. Customer benefit focus. Sound like a trusted local expert.`

  try {
    const text = await generateAIContent(prompt, { maxTokens: 2048 })
    return NextResponse.json({ content: text })
  } catch (error) {
    if (isAIConfigError(error)) return aiNotConfiguredResponse()
    console.error('NVIDIA generate-post error:', error)
    return NextResponse.json({ error: 'Failed to generate post' }, { status: 500 })
  }
}
