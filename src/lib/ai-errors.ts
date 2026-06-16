export const AI_NOT_CONFIGURED = 'AI_NOT_CONFIGURED'

export function isAIConfigError(error: unknown): boolean {
  return error instanceof Error && error.message.includes('NVIDIA_API_KEY')
}

export function aiNotConfiguredResponse(): Response {
  return Response.json(
    {
      error: 'AI is not configured yet. Add NVIDIA_API_KEY in Vercel and redeploy.',
      code: AI_NOT_CONFIGURED,
    },
    { status: 503 }
  )
}
