import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, BrainCircuit, Check, ClipboardCheck, FileText, LoaderCircle, LockKeyhole, ShieldCheck, Sparkles, X } from 'lucide-react';
import { analyzeNote } from './api';
import { createLocalDraft, formatTag } from './lib';
import type { Asset, EntryStatus, ServiceDraft, ServiceEntry } from './types';

interface Props {
  assets: Asset[];
  defaultAssetId?: string;
  defaultTechnician: string;
  onClose: () => void;
  onSave: (entry: ServiceEntry, technician: string) => void;
}

interface SpeechRecognitionEventLike { results: ArrayLike<{ 0: { transcript: string } }>; }
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function speechRecognitionConstructor(): SpeechRecognitionConstructor | undefined {
  const windowWithSpeech = window as unknown as { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor };
  return windowWithSpeech.SpeechRecognition ?? windowWithSpeech.webkitSpeechRecognition;
}

export function NoteComposer({ assets, defaultAssetId, defaultTechnician, onClose, onSave }: Props) {
  const [assetId, setAssetId] = useState(defaultAssetId ?? assets[0].id);
  const [technician, setTechnician] = useState(defaultTechnician);
  const [shift, setShift] = useState('Day');
  const [note, setNote] = useState('');
  const [accessCode, setAccessCode] = useState(() => sessionStorage.getItem('coldtrace.access-code') ?? '');
  const [draft, setDraft] = useState<ServiceDraft | null>(null);
  const [source, setSource] = useState<'ai' | 'local'>('local');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [listening, setListening] = useState(false);
  const Speech = speechRecognitionConstructor();

  useEffect(() => {
    sessionStorage.setItem('coldtrace.access-code', accessCode);
  }, [accessCode]);

  useEffect(() => {
    if (!listening) return;
    const recognition = new Speech!();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join(' ');
      setNote((current) => `${current}${current ? ' ' : ''}${transcript}`);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => { setListening(false); setMessage('Voice capture stopped. You can keep typing the note.'); };
    recognition.start();
    return () => recognition.stop();
  }, [listening, Speech]);

  const localDraft = () => {
    setBusy(true);
    setMessage('');
    try {
      setDraft(createLocalDraft(note));
      setSource('local');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not create a draft.');
    } finally {
      setBusy(false);
    }
  };

  const aiDraft = async () => {
    if (!note.trim()) { setMessage('Add a technician note before creating a draft.'); return; }
    setBusy(true);
    setMessage('');
    const asset = assets.find((item) => item.id === assetId)!;
    try {
      const result = await analyzeNote({ note, asset, accessCode });
      setDraft(result.draft);
      setSource('ai');
      setMessage('AI draft ready. Check every field against your observations before saving.');
    } catch (error) {
      setDraft(createLocalDraft(note));
      setSource('local');
      setMessage(`${error instanceof Error ? error.message : 'AI unavailable'} A local draft was created instead.`);
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!draft) return;
    if (!technician.trim()) { setMessage('Add your name or initials so the next shift knows who made this record.'); return; }
    const now = new Date().toISOString();
    onSave({
      ...draft,
      id: crypto.randomUUID(),
      assetId,
      technician: technician.trim(),
      shift,
      createdAt: now,
      reviewedAt: now,
      rawNote: note.trim(),
      source,
    }, technician.trim());
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}>
      <section className="composer modal-card" role="dialog" aria-modal="true" aria-labelledby="composer-title">
        <header className="modal-header">
          <div><span className="eyebrow">New service record</span><h2 id="composer-title">Leave the next shift a trail.</h2></div>
          <button className="icon-button" onClick={onClose} disabled={busy} aria-label="Close composer"><X size={20} /></button>
        </header>

        {!draft ? (
          <div className="composer-body">
            <div className="form-grid three">
              <label>Asset<select value={assetId} onChange={(event) => setAssetId(event.target.value)}>{assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.tag} · {asset.name}</option>)}</select></label>
              <label>Shift<select value={shift} onChange={(event) => setShift(event.target.value)}><option>Day</option><option>Night</option><option>Swing</option><option>Weekend</option></select></label>
              <label>Technician<input value={technician} onChange={(event) => setTechnician(event.target.value)} placeholder="Name or initials" /></label>
            </div>
            <div className="note-label"><label htmlFor="service-note">What did you observe and do?</label>{Speech && <button className={`voice-button ${listening ? 'listening' : ''}`} onClick={() => setListening(!listening)}>{listening ? 'Stop dictation' : 'Dictate note'}</button>}</div>
            <textarea id="service-note" className="service-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Example: RACK-02 low-suction lockout at 02:10. Compared transducer reading against the digital manifold. Replaced the failed transducer with the same model. Restored power and verified sensor reading. Monitor the next two compressor cycles." maxLength={6000} autoFocus />
            <div className="note-meta"><span>Stick to observations, readings, actions, and what remains.</span><span>{note.length}/6,000</span></div>
            <details className="ai-settings">
              <summary><LockKeyhole size={14} /> Live AI access <span>optional</span></summary>
              <p>The access code protects the shared AI endpoint. It is kept only for this browser session and is never sent to the AI provider.</p>
              <input type="password" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} placeholder="Workspace access code" autoComplete="off" />
            </details>
            {message && <div className="form-message"><AlertTriangle size={16} />{message}</div>}
            <footer className="composer-actions">
              <button className="button secondary" onClick={localDraft} disabled={busy}><ClipboardCheck size={17} />Local draft</button>
              <button className="button primary" onClick={aiDraft} disabled={busy}>{busy ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}{busy ? 'Structuring…' : 'Structure with AI'}<ArrowRight size={17} /></button>
            </footer>
          </div>
        ) : (
          <div className="review-body">
            <div className={`draft-banner ${source}`}>
              {source === 'ai' ? <BrainCircuit size={20} /> : <FileText size={20} />}
              <div><strong>{source === 'ai' ? 'AI-assisted draft' : 'Local structured draft'}</strong><span>Review required. Nothing is saved until you approve it.</span></div>
              <button onClick={() => { setDraft(null); setMessage(''); }}>Edit note</button>
            </div>
            <div className="form-grid review-controls">
              <label>Status<select aria-label="Status" value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as EntryStatus })}><option value="open">Open issue</option><option value="monitoring">Monitoring</option><option value="resolved">Returned to service</option></select></label>
              <label>Summary<textarea value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} rows={3} /></label>
            </div>
            {message && <div className="form-message"><AlertTriangle size={16} />{message}</div>}
            <div className="draft-columns">
              <DraftList title="Observed" items={draft.symptoms} />
              <DraftList title="Actions recorded" items={draft.actions} />
              <DraftList title="Readings" items={draft.readings.map((reading) => `${reading.label}: ${reading.value} ${reading.unit}`.trim())} />
              <DraftList title="Parts" items={draft.parts} />
              <DraftList title="Next-shift follow-up" items={draft.followUps} emphasis />
              <DraftList title="Safety notes" items={draft.safety} />
            </div>
            <div className="tag-row">{draft.tags.length ? draft.tags.map((tag) => <span className="tag" key={tag}>{formatTag(tag)}</span>) : <span className="muted">No issue tags assigned</span>}</div>
            <div className="safety-note"><ShieldCheck size={18} /><span>Technician verification controls the record. ColdTrace never authorizes equipment operation or safety bypasses.</span></div>
            <footer className="composer-actions"><span className="reviewed-label"><Check size={16} />Saving marks this draft technician-reviewed</span><button className="button primary" onClick={save}><Check size={18} />Approve & save record</button></footer>
          </div>
        )}
      </section>
    </div>
  );
}

function DraftList({ title, items, emphasis = false }: { title: string; items: string[]; emphasis?: boolean }) {
  return <div className={`draft-section ${emphasis ? 'emphasis' : ''}`}><h3>{title}<span>{items.length}</span></h3>{items.length ? <ul>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul> : <p>None recorded in the note.</p>}</div>;
}
