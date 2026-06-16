import OpenAI from 'openai'
import type { ChatCompletionCreateParamsStreaming } from 'openai/resources/chat'

const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1'
const DEFAULT_MAX_TOKENS = 4096
const DEFAULT_REASONING_BUDGET = 2048

export const NVIDIA_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b'

let nvidiaClient: OpenAI | null = null

interface GenerateAIContentOptions {
  maxTokens?: number
  reasoningBudget?: number
  temperature?: number
}

type NvidiaChatCompletionParams = ChatCompletionCreateParamsStreaming & {
  reasoning_budget: number
  chat_template_kwargs: {
    enable_thinking: boolean
  }
}

type NvidiaChatCompletionChunk = {
  choices?: Array<{
    delta?: {
      content?: string | null
      reasoning_content?: string | null
    }
  }>
}

function getEnvInt(name: string, fallback: number): number {
  const value = process.env[name]?.trim()
  if (!value) return fallback

  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : fallback
}

function getNvidiaClient(): OpenAI {
  const apiKey = process.env.NVIDIA_API_KEY?.trim()
  if (!apiKey) {
    throw new Error('NVIDIA_API_KEY is not set')
  }

  if (!nvidiaClient) {
    nvidiaClient = new OpenAI({
      apiKey,
      baseURL: NVIDIA_BASE_URL,
    })
  }

  return nvidiaClient
}

export async function generateAIContent(
  prompt: string,
  options: GenerateAIContentOptions = {}
): Promise<string> {
  const maxTokens = options.maxTokens ?? DEFAULT_MAX_TOKENS
  const requestedReasoningBudget =
    options.reasoningBudget ?? getEnvInt('NVIDIA_REASONING_BUDGET', DEFAULT_REASONING_BUDGET)
  const reasoningBudget = Math.min(requestedReasoningBudget, Math.max(1, Math.floor(maxTokens / 2)))

  const body: NvidiaChatCompletionParams = {
    model: NVIDIA_MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature: options.temperature ?? 0.7,
    top_p: 0.95,
    max_tokens: maxTokens,
    reasoning_budget: reasoningBudget,
    chat_template_kwargs: { enable_thinking: true },
    stream: true,
  }

  const completion = await getNvidiaClient().chat.completions.create(body)

  let content = ''

  for await (const chunk of completion as AsyncIterable<NvidiaChatCompletionChunk>) {
    content += chunk.choices?.[0]?.delta?.content ?? ''
  }

  const text = content.trim()
  if (!text) {
    throw new Error('NVIDIA returned an empty AI response')
  }

  return text
}
