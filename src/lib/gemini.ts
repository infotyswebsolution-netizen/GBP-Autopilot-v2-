import { GoogleGenerativeAI } from '@google/generative-ai'

function getClient(): GoogleGenerativeAI {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set')
  return new GoogleGenerativeAI(apiKey)
}

export function getGeminiModel() {
  return getClient().getGenerativeModel({ model: 'gemini-2.5-flash-preview-05-20' })
}
