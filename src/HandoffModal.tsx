import { useState } from 'react';
import { Check, Copy, Download, Printer, ShieldCheck, X } from 'lucide-react';
import { downloadText } from './lib';

export function HandoffModal({ content, onClose }: { content: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="handoff-modal modal-card" role="dialog" aria-modal="true" aria-labelledby="handoff-title">
        <header className="modal-header"><div><span className="eyebrow">Ready for review</span><h2 id="handoff-title">Next-shift handoff</h2></div><button className="icon-button" onClick={onClose} aria-label="Close handoff"><X size={20} /></button></header>
        <div className="handoff-toolbar"><button className="button secondary" onClick={copy}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? 'Copied' : 'Copy'}</button><button className="button secondary" onClick={() => downloadText('coldtrace-handoff.md', content, 'text/markdown')}><Download size={17} />Download</button><button className="button secondary" onClick={() => window.print()}><Printer size={17} />Print</button></div>
        <pre className="handoff-document">{content}</pre>
        <div className="safety-note"><ShieldCheck size={18} /><span>Review against current field conditions before beginning work. Historical notes are not a substitute for diagnostics or site procedures.</span></div>
      </section>
    </div>
  );
}
