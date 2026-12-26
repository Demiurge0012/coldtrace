import { describe, expect, it } from 'vitest';
import { buildHandoff, createLocalDraft, detectRepeatPatterns, entriesToCsv } from './lib';
import { ASSETS, DEMO_ENTRIES } from './demo';

const reference = new Date('2026-12-26T12:00:00.000Z');

describe('createLocalDraft', () => {
  it('returns a resolved record only when the note says service was restored', () => {
    const draft = createLocalDraft('Replaced the failed transformer. Verified operation and returned the unit to service.');
    expect(draft.status).toBe('resolved');
    expect(draft.tags).toContain('electrical');
    expect(draft.actions.some((action) => /Replaced/.test(action))).toBe(true);
  });

  it('keeps monitoring work visible instead of closing it', () => {
    const draft = createLocalDraft('Reset the low-suction lockout. Unit is running; monitor the next two cycles.');
    expect(draft.status).toBe('monitoring');
    expect(draft.tags).toContain('low-suction');
    expect(draft.followUps.join(' ')).toMatch(/monitor/i);
    expect(draft.actions.join(' ')).not.toMatch(/monitor/i);
    expect(draft.safety).toEqual([]);
  });

  it('extracts only measurements explicitly reported by the technician', () => {
    const draft = createLocalDraft('Superheat 8.2F. Discharge pressure was 225 psig. Current: 47.3 amps. Verified readings.');
    expect(draft.readings).toEqual(expect.arrayContaining([
      { label: 'Superheat', value: '8.2', unit: '°F' },
      { label: 'Discharge pressure', value: '225', unit: 'psig' },
      { label: 'Current', value: '47.3', unit: 'A' },
    ]));
  });

  it('rejects empty notes', () => {
    expect(() => createLocalDraft('   ')).toThrow('Add a technician note');
  });
});

describe('asset history', () => {
  it('detects recurring tags for one asset over the last 30 days', () => {
    const patterns = detectRepeatPatterns(DEMO_ENTRIES, ASSETS[0], reference);
    expect(patterns).toContainEqual(expect.objectContaining({ tag: 'low-suction', count: 2 }));
  });

  it('does not mix records from unrelated assets', () => {
    const patterns = detectRepeatPatterns(DEMO_ENTRIES, ASSETS[2], reference);
    expect(patterns.find((pattern) => pattern.tag === 'low-suction')).toBeUndefined();
  });

  it('creates an actionable handoff with open work before monitoring work', () => {
    const handoff = buildHandoff(DEMO_ENTRIES, ASSETS);
    expect(handoff.indexOf('CPA-01 · OPEN')).toBeLessThan(handoff.indexOf('RACK-02 · MONITORING'));
    expect(handoff).toContain('Trend room humidity');
    expect(handoff).not.toContain('## 3.');
  });
});

describe('CSV export', () => {
  it('escapes commas and quotes and retains the original technician note', () => {
    const entry = { ...DEMO_ENTRIES[0], rawNote: 'Checked "oil, level", verified', summary: 'A, B' };
    const csv = entriesToCsv([entry], ASSETS);
    expect(csv).toContain('"Checked ""oil, level"", verified"');
    expect(csv).toContain('"A, B"');
  });
});
