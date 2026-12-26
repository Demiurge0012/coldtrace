import type { ServiceDraft } from '../src/types';

interface AnalyzeRequest {
  note: string;
  asset: { tag: string; name: string; detail: string };
  accessCode: string;
}

export async function analyzeNote(input: AnalyzeRequest): Promise<{ draft: ServiceDraft; source: 'ai' | 'local' }> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const payload = await response.json() as { draft?: ServiceDraft; error?: string };
  if (!response.ok || !payload.draft) throw new Error(payload.error || 'The AI service could not structure this note.');
  return { draft: payload.draft, source: 'ai' };
}
