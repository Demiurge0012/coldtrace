import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../api/analyze.js';

function responseMock() {
  return {
    statusCode: 200,
    headers: {},
    payload: '',
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.payload = value; },
  };
}

const request = (body = {}, method = 'POST') => ({ method, body });
const validBody = {
  note: 'Verified compressor operation and returned the unit to service.',
  asset: { tag: 'RACK-02', name: 'Low-temperature rack' },
  accessCode: 'a-private-test-code',
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('AI analysis endpoint', () => {
  it('does not expose an unauthenticated billable endpoint', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'server-secret');
    vi.stubEnv('COLDTRACE_ACCESS_CODE', 'a-private-test-code');
    const res = responseMock();
    await handler(request({ ...validBody, accessCode: 'wrong' }), res);
    expect(res.statusCode).toBe(401);
  });

  it('fails transparently when AI is not configured', async () => {
    const res = responseMock();
    await handler(request(validBody), res);
    expect(res.statusCode).toBe(503);
    expect(res.payload).toContain('local draft');
  });

  it('never sends the workspace access code to the AI provider', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'server-secret');
    vi.stubEnv('COLDTRACE_ACCESS_CODE', 'a-private-test-code');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ output_text: JSON.stringify({ summary: 'Returned to service.', status: 'resolved', symptoms: [], actions: [], readings: [], parts: [], followUps: [], safety: [], tags: [] }) }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const res = responseMock();
    await handler(request(validBody), res);
    expect(res.statusCode).toBe(200);
    const providerBody = fetchMock.mock.calls[0][1].body;
    expect(providerBody).not.toContain('a-private-test-code');
    expect(providerBody).not.toContain('server-secret');
  });

  it('rejects non-POST methods', async () => {
    const res = responseMock();
    await handler(request(validBody, 'GET'), res);
    expect(res.statusCode).toBe(405);
  });
});
