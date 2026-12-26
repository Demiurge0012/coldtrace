export type EntryStatus = 'open' | 'monitoring' | 'resolved';
export type DraftSource = 'ai' | 'local';

export interface Asset {
  id: string;
  tag: string;
  name: string;
  detail: string;
  facility: string;
}

export interface Reading {
  label: string;
  value: string;
  unit: string;
}

export interface ServiceDraft {
  summary: string;
  status: EntryStatus;
  symptoms: string[];
  actions: string[];
  readings: Reading[];
  parts: string[];
  followUps: string[];
  safety: string[];
  tags: string[];
}

export interface ServiceEntry extends ServiceDraft {
  id: string;
  assetId: string;
  technician: string;
  shift: string;
  createdAt: string;
  rawNote: string;
  source: DraftSource;
  reviewedAt: string;
}

export interface WorkspaceData {
  version: 1;
  entries: ServiceEntry[];
  technician: string;
}

export const STATUS_LABELS: Record<EntryStatus, string> = {
  open: 'Open issue',
  monitoring: 'Monitoring',
  resolved: 'Returned to service',
};

export const KNOWN_TAGS = [
  'compressor',
  'controls',
  'defrost',
  'electrical',
  'low-suction',
  'oil-differential',
  'pm',
  'power',
  'refrigerant-leak',
  'temperature',
  'vfd',
] as const;
