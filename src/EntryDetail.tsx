import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Clock3, FileText, MapPin, Tag, Wrench, X } from 'lucide-react';
import { formatTag } from './lib';
import { STATUS_LABELS } from './types';
import type { Asset, ServiceEntry } from './types';

interface Props { entry: ServiceEntry; asset?: Asset; onClose: () => void; }

export function EntryDetail({ entry, asset, onClose }: Props) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="entry-detail modal-card" role="dialog" aria-modal="true" aria-labelledby="entry-title">
    <header className="modal-header"><div><div className="entry-asset"><span className={`status-dot ${entry.status}`} />{asset?.tag ?? entry.assetId}<span>·</span>{asset?.name}</div><h2 id="entry-title">Service record</h2></div><button className="icon-button" onClick={onClose} aria-label="Close record"><X size={20} /></button></header>
    <div className="entry-meta"><span><Clock3 size={15} />{new Date(entry.createdAt).toLocaleString()}</span><span><Wrench size={15} />{entry.technician}</span><span>{entry.shift} shift</span><span className={`status-pill ${entry.status}`}>{STATUS_LABELS[entry.status]}</span></div>
    <div className="entry-summary">{entry.summary}</div>
    <div className="entry-body-grid"><div><RecordSection title="Observed" items={entry.symptoms} /><RecordSection title="Actions recorded" items={entry.actions} /><RecordSection title="Readings" items={entry.readings.map((reading) => `${reading.label}: ${reading.value} ${reading.unit}`.trim())} /><RecordSection title="Parts" items={entry.parts} /></div><div><RecordSection title="Next-shift follow-up" items={entry.followUps} emphasis /><RecordSection title="Safety notes" items={entry.safety} /><section className="record-section"><h3><Tag size={15} />Issue tags</h3><div className="tag-row">{entry.tags.map((tag) => <span className="tag" key={tag}>{formatTag(tag)}</span>)}</div></section></div></div>
    <details className="raw-note"><summary><FileText size={15} />Original technician note</summary><p>{entry.rawNote}</p></details>
    <footer className="record-provenance"><CheckCircle2 size={16} /><span>Technician-reviewed {new Date(entry.reviewedAt).toLocaleString()} · {entry.source === 'ai' ? 'AI-assisted structure' : 'Local structure'}</span><span><MapPin size={14} />{asset?.facility}</span></footer>
  </section></div>;
}

function RecordSection({ title, items, emphasis = false }: { title: string; items: string[]; emphasis?: boolean }) {
  return <section className={`record-section ${emphasis ? 'emphasis' : ''}`}><h3>{title === 'Observed' ? <Activity size={15} /> : title === 'Next-shift follow-up' ? <AlertTriangle size={15} /> : <ArrowUpRight size={15} />}{title}</h3>{items.length ? <ul>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul> : <p>None recorded.</p>}</section>;
}
