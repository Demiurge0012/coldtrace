import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, ArrowRight, ArrowUpRight, Boxes, Building2, CheckCircle2, ChevronRight, ClipboardList, Clock3, Download, FileClock, History, LayoutDashboard, Menu, Plus, RotateCcw, Search, ShieldCheck, Snowflake, Sparkles, Wrench, X } from 'lucide-react';
import { ASSETS, FACILITY_NAME, INITIAL_WORKSPACE } from './demo';
import { EntryDetail } from './EntryDetail';
import { HandoffModal } from './HandoffModal';
import { buildHandoff, detectRepeatPatterns, downloadText, entriesToCsv, formatTag } from './lib';
import { NoteComposer } from './NoteComposer';
import { clearWorkspace, loadWorkspace, saveWorkspace } from './storage';
import type { Asset, ServiceEntry } from './types';
import { STATUS_LABELS } from './types';
import './styles.css';

type View = 'overview' | 'assets' | 'records';

const NAV_ITEMS: Array<{ id: View; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Shift overview', icon: LayoutDashboard },
  { id: 'assets', label: 'Asset history', icon: Boxes },
  { id: 'records', label: 'All records', icon: ClipboardList },
];

function App() {
  const [workspace, setWorkspace] = useState(loadWorkspace);
  const [view, setView] = useState<View>('overview');
  const [selectedAssetId, setSelectedAssetId] = useState(ASSETS[0].id);
  const [selectedEntry, setSelectedEntry] = useState<ServiceEntry | null>(null);
  const [composerAssetId, setComposerAssetId] = useState<string | undefined>();
  const [composerOpen, setComposerOpen] = useState(false);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => saveWorkspace(workspace), [workspace]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const sortedEntries = useMemo(() => [...workspace.entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [workspace.entries]);
  const openEntries = sortedEntries.filter((entry) => entry.status === 'open');
  const monitoringEntries = sortedEntries.filter((entry) => entry.status === 'monitoring');
  const activeEntries = [...openEntries, ...monitoringEntries];
  const repeatCount = ASSETS.reduce((total, asset) => total + detectRepeatPatterns(workspace.entries, asset).length, 0);
  const handoff = buildHandoff(sortedEntries, ASSETS);

  const filteredEntries = useMemo(() => sortedEntries.filter((entry) => {
    if (view === 'assets' && entry.assetId !== selectedAssetId) return false;
    const asset = ASSETS.find((item) => item.id === entry.assetId);
    const haystack = `${entry.rawNote} ${entry.summary} ${entry.tags.join(' ')} ${entry.technician} ${asset?.tag} ${asset?.name}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  }), [query, selectedAssetId, sortedEntries, view]);

  const navigate = (next: View) => { setView(next); setQuery(''); setMobileNav(false); };
  const openAsset = (id: string) => { setSelectedAssetId(id); setView('assets'); setMobileNav(false); };
  const newRecord = (assetId?: string) => { setComposerAssetId(assetId); setComposerOpen(true); };
  const saveRecord = (entry: ServiceEntry, technician: string) => {
    setWorkspace((current) => ({ ...current, technician, entries: [...current.entries, entry] }));
    setComposerOpen(false);
    setToast(`Record saved to ${ASSETS.find((asset) => asset.id === entry.assetId)?.tag}.`);
    setSelectedAssetId(entry.assetId);
  };
  const resetDemo = () => {
    if (!window.confirm('Reset this browser to the synthetic demo workspace? Records you added here will be removed.')) return;
    clearWorkspace();
    setWorkspace(INITIAL_WORKSPACE);
    setToast('Demo workspace restored.');
  };

  const title = view === 'overview' ? 'Shift overview' : view === 'assets' ? 'Asset history' : 'All service records';

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Snowflake size={24} strokeWidth={1.8} /></div><div><strong>ColdTrace</strong><span>Every repair leaves a trail.</span></div><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={20} /></button></div>
        <div className="workspace-card"><div className="workspace-icon"><Building2 size={18} /></div><div><strong>North Plant</strong><span>Demo workspace</span></div><ChevronRight size={16} /></div>
        <nav className="main-nav" aria-label="Main navigation">
          <span className="nav-label">Workspace</span>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => <button key={id} className={view === id ? 'active' : ''} onClick={() => navigate(id)}><Icon size={18} />{label}{id === 'overview' && activeEntries.length > 0 && <span className="nav-count">{activeEntries.length}</span>}</button>)}
        </nav>
        <div className="sidebar-insight"><div className="insight-icon"><Sparkles size={18} /></div><h3>Built for the turnover.</h3><p>Keep observations, readings, repairs, and open follow-ups connected to the asset—not buried in a text thread.</p><button onClick={() => setHandoffOpen(true)}>Preview handoff<ArrowUpRight size={15} /></button></div>
        <footer className="sidebar-footer"><div><ShieldCheck size={16} /><span>Local-first · Technician reviewed</span></div><button onClick={resetDemo}><RotateCcw size={14} />Reset demo data</button></footer>
      </aside>
      {mobileNav && <button className="nav-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation" />}

      <main className="main-content">
        <header className="topbar"><button className="menu-button" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21} /></button><div><span className="facility-label"><span className="live-dot" />{FACILITY_NAME}</span><h1>{title}</h1></div><div className="topbar-actions"><label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search asset, fault, or note" aria-label="Search service records" /></label><button className="button secondary export-button" onClick={() => downloadText('coldtrace-records.csv', entriesToCsv(sortedEntries, ASSETS), 'text/csv')}><Download size={17} />Export</button><button className="button primary" onClick={() => newRecord()}><Plus size={18} />New record</button></div></header>

        {query && <div className="search-notice"><Search size={16} />Showing {filteredEntries.length} matching records across {view === 'assets' ? 'this asset' : 'the workspace'}.<button onClick={() => setQuery('')}>Clear search</button></div>}

        {!query && view === 'overview' && <Overview openEntries={openEntries} monitoringEntries={monitoringEntries} activeEntries={activeEntries} entries={sortedEntries} repeatCount={repeatCount} onEntry={setSelectedEntry} onAsset={openAsset} onHandoff={() => setHandoffOpen(true)} onNew={() => newRecord()} />}
        {!query && view === 'assets' && <AssetHistory entries={sortedEntries} selectedAssetId={selectedAssetId} onSelectAsset={setSelectedAssetId} onEntry={setSelectedEntry} onNew={newRecord} />}
        {(view === 'records' || query) && <Records entries={filteredEntries} onEntry={setSelectedEntry} onNew={() => newRecord()} query={query} />}
      </main>

      {composerOpen && <NoteComposer assets={ASSETS} defaultAssetId={composerAssetId ?? selectedAssetId} defaultTechnician={workspace.technician} onClose={() => setComposerOpen(false)} onSave={saveRecord} />}
      {handoffOpen && <HandoffModal content={handoff} onClose={() => setHandoffOpen(false)} />}
      {selectedEntry && <EntryDetail entry={selectedEntry} asset={ASSETS.find((asset) => asset.id === selectedEntry.assetId)} onClose={() => setSelectedEntry(null)} />}
      {toast && <div className="toast"><CheckCircle2 size={18} />{toast}</div>}
    </div>
  );
}

interface OverviewProps {
  openEntries: ServiceEntry[];
  monitoringEntries: ServiceEntry[];
  activeEntries: ServiceEntry[];
  entries: ServiceEntry[];
  repeatCount: number;
  onEntry: (entry: ServiceEntry) => void;
  onAsset: (id: string) => void;
  onHandoff: () => void;
  onNew: () => void;
}

function Overview({ openEntries, monitoringEntries, activeEntries, entries, repeatCount, onEntry, onAsset, onHandoff, onNew }: OverviewProps) {
  return <>
    <section className="metric-grid">
      <MetricCard label="Open issues" value={openEntries.length} detail="Need action or diagnosis" tone="red" icon={<AlertTriangle size={20} />} />
      <MetricCard label="Monitoring" value={monitoringEntries.length} detail="Verification still active" tone="amber" icon={<Activity size={20} />} />
      <MetricCard label="Assets with history" value={ASSETS.length} detail={`${entries.length} service records retained`} tone="green" icon={<History size={20} />} />
      <MetricCard label="Repeat patterns" value={repeatCount} detail="Same asset + issue · 30 days" tone="blue" icon={<FileClock size={20} />} />
    </section>
    <div className="dashboard-grid">
      <section className="panel attention-panel"><header className="panel-header"><div><h2>Attention queue</h2><p>What the incoming shift needs to know first</p></div><span className="count-badge">{activeEntries.length} active</span></header>{activeEntries.length ? <div className="attention-list">{activeEntries.map((entry) => <AttentionRow key={entry.id} entry={entry} asset={ASSETS.find((asset) => asset.id === entry.assetId)} onClick={() => onEntry(entry)} />)}</div> : <EmptyState title="No active issues" text="New open or monitored records will appear here." action="Add a record" onAction={onNew} />}</section>
      <section className="panel handoff-panel"><header className="panel-header"><div><span className="eyebrow">Shift continuity</span><h2>Ready to hand off.</h2></div><div className="handoff-symbol"><ArrowRight size={22} /></div></header><p>{activeEntries.length ? `${activeEntries.length} active ${activeEntries.length === 1 ? 'issue' : 'issues'} organized with next steps and safety notes.` : 'No open work. Handoff will include a clear all-clear and PM reminder.'}</p><div className="handoff-mini">{activeEntries.slice(0, 2).map((entry) => <div key={entry.id}><span className={`status-dot ${entry.status}`} /><strong>{ASSETS.find((asset) => asset.id === entry.assetId)?.tag}</strong><span>{entry.followUps[0] ?? 'Verify current conditions'}</span></div>)}</div><button className="button dark full" onClick={onHandoff}>Review shift handoff<ArrowUpRight size={17} /></button><span className="microcopy">Copy, download, or print · Always technician-reviewed</span></section>
    </div>
    <section className="panel assets-panel"><header className="panel-header"><div><h2>Equipment memory</h2><p>Recurring issues and recent repair history at a glance</p></div><button className="text-button" onClick={() => onAsset(ASSETS[0].id)}>Explore assets<ArrowRight size={15} /></button></header><div className="asset-grid">{ASSETS.map((asset) => <AssetCard key={asset.id} asset={asset} entries={entries} onClick={() => onAsset(asset.id)} />)}</div></section>
  </>;
}

function MetricCard({ label, value, detail, tone, icon }: { label: string; value: number; detail: string; tone: string; icon: React.ReactNode }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><div className="metric-copy"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></div>;
}

function AttentionRow({ entry, asset, onClick }: { entry: ServiceEntry; asset?: Asset; onClick: () => void }) {
  return <button className="attention-row" onClick={onClick}><div className={`attention-severity ${entry.status}`}>{entry.status === 'open' ? <AlertTriangle size={18} /> : <Activity size={18} />}</div><div className="attention-copy"><div><strong>{asset?.tag}</strong><span className={`status-pill ${entry.status}`}>{STATUS_LABELS[entry.status]}</span><span className="shift-label">{entry.shift} shift</span></div><p>{entry.summary}</p>{entry.followUps.length > 0 && <span className="next-step"><ArrowRight size={13} />{entry.followUps[0]}</span>}</div><div className="attention-time"><Clock3 size={14} />{formatRelative(entry.createdAt)}<ChevronRight size={17} /></div></button>;
}

function AssetCard({ asset, entries, onClick }: { asset: Asset; entries: ServiceEntry[]; onClick: () => void }) {
  const history = entries.filter((entry) => entry.assetId === asset.id);
  const latest = history[0];
  const patterns = detectRepeatPatterns(entries, asset);
  return <button className="asset-card" onClick={onClick}><div className="asset-card-top"><div className="asset-icon"><Snowflake size={19} /></div><span className={`asset-condition ${latest?.status ?? 'resolved'}`}><span />{latest?.status === 'open' ? 'Needs attention' : latest?.status === 'monitoring' ? 'Monitoring' : 'No active entry'}</span></div><strong>{asset.tag}</strong><h3>{asset.name}</h3><p>{asset.detail}</p><div className="asset-card-bottom">{patterns.length ? <span className="repeat-badge"><RotateCcw size={13} />{patterns[0].count}× {formatTag(patterns[0].tag)}</span> : <span>{history.length} {history.length === 1 ? 'record' : 'records'}</span>}<span>View history<ArrowUpRight size={14} /></span></div></button>;
}

function AssetHistory({ entries, selectedAssetId, onSelectAsset, onEntry, onNew }: { entries: ServiceEntry[]; selectedAssetId: string; onSelectAsset: (id: string) => void; onEntry: (entry: ServiceEntry) => void; onNew: (id?: string) => void }) {
  const asset = ASSETS.find((item) => item.id === selectedAssetId)!;
  const history = entries.filter((entry) => entry.assetId === selectedAssetId);
  const patterns = detectRepeatPatterns(entries, asset);
  return <div className="asset-layout"><aside className="asset-selector"><div className="asset-selector-label">Equipment</div>{ASSETS.map((item) => <button key={item.id} className={item.id === selectedAssetId ? 'active' : ''} onClick={() => onSelectAsset(item.id)}><Snowflake size={17} /><div><strong>{item.tag}</strong><span>{item.name}</span></div><ChevronRight size={15} /></button>)}</aside><div className="asset-history-main"><section className="asset-hero"><div><span className="eyebrow">{asset.facility}</span><h2>{asset.tag} <span>·</span> {asset.name}</h2><p>{asset.detail}</p></div><button className="button primary" onClick={() => onNew(asset.id)}><Plus size={17} />Add to history</button></section>{patterns.length > 0 && <section className="pattern-banner"><div><RotateCcw size={20} /></div><span><strong>{patterns.length} repeat {patterns.length === 1 ? 'pattern' : 'patterns'} in 30 days</strong><small>History can focus the next inspection. A pattern is not a diagnosis.</small></span><div className="pattern-tags">{patterns.map((pattern) => <span key={pattern.tag}>{pattern.count}× {formatTag(pattern.tag)}</span>)}</div></section>}<section className="panel history-panel"><header className="panel-header"><div><h2>Service timeline</h2><p>{history.length} technician-reviewed {history.length === 1 ? 'record' : 'records'}</p></div></header><div className="timeline">{history.map((entry) => <button className="timeline-entry" key={entry.id} onClick={() => onEntry(entry)}><div className={`timeline-marker ${entry.status}`}><Wrench size={15} /></div><div className="timeline-date"><strong>{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(entry.createdAt))}</strong><span>{new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(entry.createdAt))}</span></div><div className="timeline-copy"><div><span className={`status-pill ${entry.status}`}>{STATUS_LABELS[entry.status]}</span><span>{entry.technician}</span><span>{entry.shift} shift</span></div><p>{entry.summary}</p><span className="tag-row">{entry.tags.map((tag) => <span className="tag" key={tag}>{formatTag(tag)}</span>)}</span></div><ArrowUpRight className="timeline-arrow" size={18} /></button>)}</div></section></div></div>;
}

function Records({ entries, onEntry, onNew, query }: { entries: ServiceEntry[]; onEntry: (entry: ServiceEntry) => void; onNew: () => void; query: string }) {
  return <section className="panel records-panel"><header className="panel-header"><div><h2>{query ? 'Search results' : 'Complete service log'}</h2><p>{entries.length} records · Original notes and reviewed structure preserved</p></div></header>{entries.length ? <div className="records-table"><div className="record-table-head"><span>Asset</span><span>Status</span><span>Summary</span><span>Technician</span><span>Date</span><span /></div>{entries.map((entry) => <button className="record-table-row" key={entry.id} onClick={() => onEntry(entry)}><span className="record-asset"><strong>{ASSETS.find((asset) => asset.id === entry.assetId)?.tag}</strong><small>{ASSETS.find((asset) => asset.id === entry.assetId)?.name}</small></span><span><span className={`status-pill ${entry.status}`}>{STATUS_LABELS[entry.status]}</span></span><span className="record-summary">{entry.summary}</span><span>{entry.technician}</span><span>{formatDate(entry.createdAt)}</span><ArrowUpRight size={16} /></button>)}</div> : <EmptyState title="No matching records" text="Try a different asset tag, issue, technician, or note." action={query ? undefined : 'New service record'} onAction={onNew} />}</section>;
}

function EmptyState({ title, text, action, onAction }: { title: string; text: string; action?: string; onAction: () => void }) {
  return <div className="empty-state"><ClipboardList size={28} /><h3>{title}</h3><p>{text}</p>{action && <button className="button secondary" onClick={onAction}><Plus size={16} />{action}</button>}</div>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

function formatRelative(value: string) {
  const hours = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 3600000));
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export default App;
