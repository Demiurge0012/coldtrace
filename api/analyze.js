const TAGS = ['compressor', 'controls', 'defrost', 'electrical', 'low-suction', 'oil-differential', 'pm', 'power', 'refrigerant-leak', 'temperature', 'vfd'];

const schema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    summary: { type: 'string', description: 'Factual handoff summary in 45 words or fewer.' },
    status: { type: 'string', enum: ['open', 'monitoring', 'resolved'] },
    symptoms: { type: 'array', items: { type: 'string' } },
    actions: { type: 'array', items: { type: 'string' } },
    readings: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: { label: { type: 'string' }, value: { type: 'string' }, unit: { type: 'string' } },
        required: ['label', 'value', 'unit'],
      },
    },
    parts: { type: 'array', items: { type: 'string' } },
    followUps: { type: 'array', items: { type: 'string' } },
    safety: { type: 'array', items: { type: 'string' } },
    tags: { type: 'array', items: { type: 'string', enum: TAGS }, uniqueItems: true },
  },
  required: ['summary', 'status', 'symptoms', 'actions', 'readings', 'parts', 'followUps', 'safety', 'tags'],
};

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function validSecret(provided, expected) {
  return typeof provided === 'string' && typeof expected === 'string' && expected.length >= 12 && provided === expected;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Method not allowed.' });
  }

  const { note, asset, accessCode } = req.body ?? {};
  if (!process.env.OPENAI_API_KEY || !process.env.COLDTRACE_ACCESS_CODE) {
    return send(res, 503, { error: 'AI is not configured for this deployment. You can still save a local draft.' });
  }
  if (!validSecret(accessCode, process.env.COLDTRACE_ACCESS_CODE)) {
    return send(res, 401, { error: 'Enter the workspace access code, or continue with a local draft.' });
  }
  if (typeof note !== 'string' || !note.trim() || note.length > 6000 || !asset?.tag || !asset?.name) {
    return send(res, 400, { error: 'Provide a valid note of up to 6,000 characters and an asset.' });
  }

  const system = `You structure industrial and commercial HVAC/R technician notes into factual maintenance records. Do not diagnose causes, invent actions, infer measurements, add parts, or give instructions that are not explicitly present in the note. Do not authorize energizing equipment, bypassing safeties, releasing refrigerant, or performing work beyond the technician's qualifications. Preserve uncertainty. If a follow-up is ambiguous, write a verification step rather than a diagnosis. Status meanings: resolved means the note explicitly says the unit was returned to normal service; monitoring means operation resumed but verification or observation remains; open means corrective work, a part, approval, or diagnosis remains. Use only controlled tags that are directly supported by the note.`;
  const user = `Asset: ${asset.tag} — ${asset.name}\nAsset context: ${String(asset.detail ?? '').slice(0, 300)}\nTechnician note:\n${note.trim()}`;

  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        input: [
          { role: 'system', content: [{ type: 'input_text', text: system }] },
          { role: 'user', content: [{ type: 'input_text', text: user }] },
        ],
        text: { format: { type: 'json_schema', name: 'coldtrace_service_record', strict: true, schema } },
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!upstream.ok) return send(res, 502, { error: 'The AI provider is temporarily unavailable. Continue with a local draft.' });

    const data = await upstream.json();
    if (typeof data.output_text !== 'string') return send(res, 502, { error: 'The AI provider returned an unreadable draft. Continue with a local draft.' });
    const draft = JSON.parse(data.output_text);
    if (!['open', 'monitoring', 'resolved'].includes(draft.status) || typeof draft.summary !== 'string') {
      return send(res, 502, { error: 'The AI provider returned an invalid draft. Continue with a local draft.' });
    }
    return send(res, 200, { draft });
  } catch {
    return send(res, 502, { error: 'The AI provider could not be reached. Continue with a local draft.' });
  }
}
