import { useEffect, useMemo, useState } from 'react';
import { Leaf, Plus, Search, MapPin, Clock3, CheckCircle2, AlertCircle, Trash2, X, ArrowUpRight, Recycle, Droplets, Wind, Trees, Menu } from 'lucide-react';

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const categories = ['Waste', 'Water', 'Air', 'Green Spaces', 'Other'];
const statuses = ['Pending', 'Under Review', 'In Progress', 'Resolved'];
const icons = { Waste: Recycle, Water: Droplets, Air: Wind, 'Green Spaces': Trees, Other: AlertCircle };
const emptyForm = { title: '', category: 'Waste', description: '', location: '', photoUrl: '' };

function App() {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({ total: 0, open: 0, resolved: 0, inProgress: 0, byCategory: {} });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [apiState, setApiState] = useState('Checking connection');

  async function load() {
    try {
      const [r, s, h] = await Promise.all([
        fetch(`${API}/api/reports`).then(x => { if (!x.ok) throw new Error(); return x.json(); }),
        fetch(`${API}/api/stats`).then(x => x.json()),
        fetch(`${API}/api/health`).then(x => x.json())
      ]);
      setReports(r); setStats(s); setApiState(h.database === 'mongodb' ? 'MongoDB connected' : 'Demo mode');
    } catch { setApiState('API unavailable'); setNotice('Could not connect to the API. Start the backend and refresh.'); }
  }
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => reports.filter(r => {
    const matchesQuery = [r.title, r.description, r.location, r.category].join(' ').toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (filter === 'All' || r.status === filter);
  }), [reports, query, filter]);

  async function createReport(e) {
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      const res = await fetch(`${API}/api/reports`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Unable to submit report');
      setModal(false); setForm(emptyForm); setNotice('Report submitted successfully.'); await load();
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }
  async function updateStatus(id, status) {
    try {
      const res = await fetch(`${API}/api/reports/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      if (!res.ok) throw new Error();
      await load();
    } catch { setNotice('Could not update status. Please try again.'); }
  }
  async function deleteReport(id) {
    if (!window.confirm('Delete this report?')) return;
    try { const res = await fetch(`${API}/api/reports/${id}`, { method: 'DELETE' }); if (!res.ok) throw new Error(); await load(); setNotice('Report deleted.'); }
    catch { setNotice('Could not delete report.'); }
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><Leaf size={21}/></span><span>greenwatch<span className="brand-dot">.</span></span></a>
      <nav><a className="nav-active" href="#dashboard">Dashboard</a><a href="#reports">Reports</a><a href="#about">About</a></nav>
      <button className="button button-primary top-cta" onClick={() => setModal(true)}><Plus size={17}/> Report an issue</button>
      <button className="mobile-menu" aria-label="Open menu"><Menu/></button>
    </header>

    <main>
      <section className="hero" id="dashboard">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse-dot"/> COMMUNITY ENVIRONMENT WATCH</div>
          <h1>Cleaner places<br/><em>start with us.</em></h1>
          <p>Spot an environmental issue? Report it, track its progress, and help make your neighbourhood a healthier place to live.</p>
          <button className="button button-light" onClick={() => setModal(true)}>Report an issue <ArrowUpRight size={17}/></button>
        </div>
        <div className="hero-art" aria-label="Illustration of a green landscape">
          <div className="sun"/><div className="hill hill-back"/><div className="hill hill-front"/>
          <div className="tree tree-one"><i/><b/></div><div className="tree tree-two"><i/><b/></div>
          <div className="hero-card"><span className="hero-card-icon"><Leaf size={17}/></span><span><b>Small actions matter</b><small>Every report makes a difference.</small></span></div>
        </div>
      </section>

      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}

      <section className="stats-grid" aria-label="Report statistics">
        <Stat icon={<ClipboardIcon/>} label="Total reports" value={stats.total} tone="green"/>
        <Stat icon={<Clock3/>} label="Awaiting resolution" value={stats.open} tone="amber"/>
        <Stat icon={<Recycle/>} label="In progress" value={stats.inProgress} tone="blue"/>
        <Stat icon={<CheckCircle2/>} label="Resolved" value={stats.resolved} tone="mint"/>
      </section>

      <section className="reports-section" id="reports">
        <div className="section-heading"><div><div className="eyebrow dark-eyebrow">COMMUNITY ACTIVITY</div><h2>Recent reports</h2><p>Explore reported issues and follow their progress.</p></div><div className="connection"><span className={apiState === 'API unavailable' ? 'status-dot offline' : 'status-dot'}/>{apiState}</div></div>
        <div className="toolbar">
          <div className="search-box"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search reports or locations..." aria-label="Search reports"/></div>
          <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by status"><option>All</option>{statuses.map(s => <option key={s}>{s}</option>)}</select>
        </div>
        {filtered.length ? <div className="report-grid">{filtered.map(report => <ReportCard key={report._id} report={report} onStatus={updateStatus} onDelete={deleteReport}/>)}</div> :
          <div className="empty-state"><span><Leaf size={25}/></span><h3>No reports found</h3><p>Try changing your search or be the first to report an issue.</p><button className="button button-primary" onClick={() => setModal(true)}><Plus size={16}/> Create a report</button></div>}
      </section>

      <section className="impact-strip" id="about"><div className="impact-icon"><Leaf size={25}/></div><div><h3>Notice it. Report it. Improve it.</h3><p>GreenWatch gives communities a simple way to make local environmental concerns visible.</p></div><div className="impact-tags"><span>SDG 11</span><span>SDG 13</span><span>SDG 15</span></div></section>
    </main>

    <footer><a className="brand footer-brand" href="#"><span className="brand-mark"><Leaf size={18}/></span><span>greenwatch<span className="brand-dot">.</span></span></a><span>A community-powered environmental reporting.</span><span>Built for a greener tomorrow.</span></footer>

    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(false); }}>
      <form className="report-modal" onSubmit={createReport}>
        <div className="modal-head"><div><div className="eyebrow dark-eyebrow">MAKE YOUR AREA BETTER</div><h2>Report an issue</h2><p>Share a few details so the community can see what needs attention.</p></div><button type="button" className="icon-button" onClick={() => setModal(false)} aria-label="Close"><X/></button></div>
        <label>Issue title<input required maxLength="90" value={form.title} onChange={e => setForm({...form, title:e.target.value})} placeholder="e.g. Garbage dumped near the park"/></label>
        <div className="form-row"><label>Category<select value={form.category} onChange={e => setForm({...form, category:e.target.value})}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>Location<input required maxLength="140" value={form.location} onChange={e => setForm({...form, location:e.target.value})} placeholder="Area, street or landmark"/></label></div>
        <label>Description<textarea required maxLength="700" rows="4" value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Describe what you noticed..."/></label>
        <label>Photo URL <span className="optional">(optional)</span><input type="url" value={form.photoUrl} onChange={e => setForm({...form, photoUrl:e.target.value})} placeholder="https://example.com/photo.jpg"/></label>
        <div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setModal(false)}>Cancel</button><button disabled={busy} className="button button-primary">{busy ? 'Submitting...' : 'Submit report'} <ArrowUpRight size={16}/></button></div>
      </form>
    </div>}
  </div>;
}

function ClipboardIcon() { return <AlertCircle/>; }
function Stat({icon,label,value,tone}) { return <div className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div><strong>{value}</strong><span>{label}</span></div></div>; }
function ReportCard({report,onStatus,onDelete}) {
  const Icon = icons[report.category] || AlertCircle;
  return <article className="report-card">
    <div className="report-top"><span className="category-icon"><Icon size={18}/></span><span className={`status-pill ${report.status.toLowerCase().replaceAll(' ','-')}`}>{report.status}</span></div>
    {report.photoUrl && <img className="report-photo" src={report.photoUrl} alt="Submitted evidence" onError={e => e.currentTarget.style.display='none'}/>}
    <div className="report-content"><span className="category-label">{report.category}</span><h3>{report.title}</h3><p>{report.description}</p><div className="report-meta"><span><MapPin size={14}/>{report.location}</span><span><Clock3 size={14}/>{new Date(report.createdAt).toLocaleDateString()}</span></div></div>
    <div className="card-actions"><label className="status-control"><span>Update status</span><select value={report.status} onChange={e => onStatus(report._id,e.target.value)} aria-label={`Update status for ${report.title}`}>{statuses.map(s => <option key={s}>{s}</option>)}</select></label><button className="delete-button" onClick={() => onDelete(report._id)} aria-label={`Delete ${report.title}`}><Trash2 size={16}/></button></div>
  </article>;
}
export default App;