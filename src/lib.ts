import type { Asset, EntryStatus, Reading, ServiceDraft, ServiceEntry } from './types';

const TAG_PATTERNS: Array<[string, RegExp]> = [
  ['oil-differential', /oil[- ]differential|low oil/i],
  ['low-suction', /low[- ]suction|suction lockout/i],
  ['refrigerant-leak', /refrigerant leak|leak test|leak detection/i],
  ['defrost', /defrost/i],
  ['vfd', /\bvfd\b|variable.frequency|\bdrive\b/i],
  ['compressor', /compressor|screw|scroll/i],
  ['controls', /\bbas\b|\bbms\b|controller|transducer|sensor|thermostat|control circuit/i],
  ['electrical', /480v|240v|208v|120v|24v|transformer|contactor|wiring| motor |electrical/i],
  ['power', /power failure|loss of power|no power|incoming power/i],
  ['temperature', /temperature|humidity|superheat|subcool/i],
  ['pm', /\bpm\b|preventive|preventative|inspection|scheduled maintenance/i],
];

const READING_PATTERNS: Array<{ label: string; unit: string; pattern: RegExp }> = [
  { label: 'Superheat', unit: '°F', pattern: /superheat\s*(?:of|was|at|=|:)?\s*(-?\d+(?:\.\d+)?)/i },
  { label: 'Subcooling', unit: '°F', pattern: /subcool(?:ing)?\s*(?:of|was|at|=|:)?\s*(-?\d+(?:\.\d+)?)/i },
  { label: 'Suction pressure', unit: 'psig', pattern: /suction pressure\s*(?:of|was|at|=|:)?\s*(-?\d+(?:\.\d+)?)/i },
  { label: 'Discharge pressure', unit: 'psig', pattern: /discharge pressure\s*(?:of|was|at|=|:)?\s*(-?\d+(?:\.\d+)?)/i },
  { label: 'Supply voltage', unit: 'V', pattern: /(?:supply voltage|voltage)\s*(?:of|was|at|=|:)?\s*(-?\d+(?:\.\d+)?)/i },
  { label: 'Current', unit: 'A', pattern: /(?:current|amp draw|amps)\s*(?:of|was|at|=|:)?\s*(-?\d+(?:\.\d+)?)/i },
  { label: 'Temperature', unit: '°F', pattern: /(?:room |supply |return )?temperature\s*(?:of|was|at|=|:)?\s*(-?\d+(?:\.\d+)?)/i },
  { label: 'Humidity', unit: '%RH', pattern: /humidity\s*(?:of|was|at|=|:)?\s*(-?\d+(?:\.\d+)?)/i },
];

function cleanFragment(value: string): string {
  return value.replace(/^[\s,;:.-]+|[\s,;:.-]+$/g, '').replace(/^(?:the|a|an)\s+/i, '');
}

function sentenceFragments(note: string): string[] {
  return note
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function createLocalDraft(note: string): ServiceDraft {
  const cleanNote = note.trim();
  if (!cleanNote) throw new Error('Add a technician note before creating a draft.');

  const sentences = sentenceFragments(cleanNote);
  const tags = TAG_PATTERNS.filter(([, pattern]) => pattern.test(cleanNote)).map(([tag]) => tag);
  const readings: Reading[] = READING_PATTERNS.flatMap(({ label, unit, pattern }) => {
    const match = cleanNote.match(pattern);
    return match ? [{ label, value: match[1], unit }] : [];
  });

  const actionMatches = cleanNote.matchAll(/(?:^|[.!?;]\s+)((?:replaced|installed|cleaned|checked|verified|restored|reset|repaired|adjusted|isolated|tested|measured|resecured|recorded|completed|inspected|returned)\b[^.!?;]+)/gi);
  const actions = Array.from(actionMatches, (match) => titleCase(cleanFragment(match[1]))).slice(0, 8);

  const followMatches = cleanNote.matchAll(/(?:^|[.!?;]\s+)((?:need(?:s)? to|next shift should|follow up|monitor|watch|recheck|schedule|vendor to)\b[^.!?]+)/gi);
  const followUps = Array.from(followMatches, (match) => titleCase(cleanFragment(match[1]))).slice(0, 6);

  const symptomMatches = cleanNote.matchAll(/(?:^|[.!?]\s+)((?:found|no cooling|not responding|alarm(?:ed)?|lockout|tripped|failure|fault|leaking|short[- ]cycling|high humidity|low suction)\b[^.!?]+)/gi);
  const symptoms = Array.from(symptomMatches, (match) => titleCase(cleanFragment(match[1]))).slice(0, 6);
  if (!symptoms.length && sentences[0] && /no cooling|not responding|alarm|lockout|tripped|failure|fault|leak(?:ing)?|short[- ]cycling|high humidity|low[- ]suction/i.test(sentences[0])) {
    symptoms.push(titleCase(cleanFragment(sentences[0])));
  }

  const partMatches = cleanNote.matchAll(/(?:replaced|installed)\s+(?:the\s+)?([^,.!?;]+)/gi);
  const parts = Array.from(partMatches, (match) => cleanFragment(match[1])).filter((part) => part.length > 2 && part.length < 100).slice(0, 5);

  const safety = sentences.filter((sentence) => /lockout\s*(?:\/|-)\s*tagout|\bloto\b|isolated power|\bppe\b|safety limit|confirmed zero energy/i.test(sentence)).slice(0, 5);

  let status: EntryStatus = 'open';
  if (/returned? (?:the )?(?:unit )?(?:to|into) service|back in service|returned to automatic|restored (?:normal )?(?:operation|service)/i.test(cleanNote)) status = 'resolved';
  if (/monitor|watch|next (?:cycle|shift)|recheck|trend|pending|awaiting|remains open/i.test(cleanNote)) status = 'monitoring';
  if (/vendor to|need(?:s)?\s+(?:a\s+)?(?:replacement|approval|vendor|part)|awaiting/i.test(cleanNote)) status = 'open';

  const first = titleCase(sentences[0].replace(/\s+/g, ' '));
  const outcome = status === 'resolved'
    ? 'Recorded as returned to service after technician review.'
    : status === 'monitoring'
      ? 'Verification or monitoring remains with the next shift.'
      : 'Further diagnosis or corrective action remains open.';

  return {
    summary: `${first}${/[.!?]$/.test(first) ? '' : '.'} ${outcome}`,
    status,
    symptoms: symptoms.length ? symptoms : ['Technician-reported equipment issue'],
    actions,
    readings,
    parts,
    followUps,
    safety,
    tags,
  };
}

export function detectRepeatPatterns(entries: ServiceEntry[], asset: Asset, reference = new Date()): Array<{ tag: string; count: number; latest: string }> {
  const cutoff = reference.getTime() - 30 * 24 * 60 * 60 * 1000;
  const recent = entries.filter((entry) => entry.assetId === asset.id && new Date(entry.createdAt).getTime() >= cutoff);
  return Array.from(new Set(recent.flatMap((entry) => entry.tags))).flatMap((tag) => {
    const matches = recent.filter((entry) => entry.tags.includes(tag)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return matches.length >= 2 ? [{ tag, count: matches.length, latest: matches[0].createdAt }] : [];
  }).sort((a, b) => b.count - a.count);
}

export function formatTag(tag: string): string {
  return tag.split('-').map((word) => word === 'vfd' || word === 'pm' ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export function buildHandoff(entries: ServiceEntry[], assets: Asset[]): string {
  const active = entries
    .filter((entry) => entry.status !== 'resolved')
    .sort((a, b) => (a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === 'open' ? -1 : 1));
  const lines = ['# HVAC/R shift handoff', `Generated: ${new Date().toLocaleString()}`, ''];
  if (!active.length) return `${lines.join('\n')}No open or monitored issues. Review scheduled PMs and asset history before starting work.`;

  active.forEach((entry, index) => {
    const asset = assets.find((item) => item.id === entry.assetId);
    lines.push(`## ${index + 1}. ${asset?.tag ?? 'Unknown asset'} · ${entry.status === 'open' ? 'OPEN' : 'MONITORING'}`);
    lines.push(entry.summary);
    if (entry.followUps.length) lines.push(`Next: ${entry.followUps.join('; ')}`);
    else lines.push('Next: Verify current conditions with the outgoing technician before work.');
    if (entry.safety.length) lines.push(`Safety: ${entry.safety.join('; ')}`);
    lines.push(`Last entry: ${new Date(entry.createdAt).toLocaleString()} · ${entry.technician || 'Unassigned technician'}`, '');
  });
  lines.push('Technician verification required. This handoff does not authorize energizing equipment, bypassing safeties, or releasing refrigerant.');
  return lines.join('\n');
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function entriesToCsv(entries: ServiceEntry[], assets: Asset[]): string {
  const rows = [
    ['Date', 'Asset', 'Status', 'Technician', 'Shift', 'Summary', 'Tags', 'Raw note', 'Source'],
    ...entries.map((entry) => [
      entry.createdAt,
      assets.find((asset) => asset.id === entry.assetId)?.tag ?? entry.assetId,
      entry.status,
      entry.technician,
      entry.shift,
      entry.summary,
      entry.tags.join('; '),
      entry.rawNote,
      entry.source,
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function downloadText(filename: string, content: string, type = 'text/plain'): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
