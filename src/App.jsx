import React, { useMemo, useState } from "react";
import {
  Activity, AlertTriangle, BarChart3, Bell, ChevronDown, ClipboardList,
  Clock3, Filter, LayoutDashboard, Menu, Plus, RotateCcw, Search,
  ShieldCheck, Sparkles, TrendingUp, UserRound, X
} from "lucide-react";
import ReportForm from "./components/ReportForm.jsx";
import ReportDetail from "./components/ReportDetail.jsx";
import { calculateAnalytics } from "./analytics.js";
import { createReportId, loadReports, resetReports, saveReports } from "./storage.js";

const NAV = [
  ["overview", LayoutDashboard, "Overview"],
  ["management", ClipboardList, "Issue management"],
  ["student", UserRound, "Student reporting"],
  ["insights", Sparkles, "Intelligence"],
];

export default function App() {
  const [reports, setReports] = useState(loadReports);
  const [view, setView] = useState("overview");
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const analytics = useMemo(() => calculateAnalytics(reports), [reports]);
  const persist = rows => { setReports(rows); saveReports(rows); };

  function createReport(form) {
    const now = new Date().toISOString();
    const ticket = {
      id: createReportId(reports), title: form.title.trim(), description: form.description.trim(),
      category: form.analysis.category, priority: form.analysis.priority,
      department: form.analysis.department, assignedDepartment: form.analysis.department,
      location: { block: form.block.trim(), floor: form.floor.trim(), area: form.area.trim() },
      locationText: form.locationText, status: "Submitted", anonymous: form.anonymous,
      createdAt: now, updatedAt: now, ...form.analysis,
      history: [{ status: "Submitted", at: now, note: "Report submitted" }],
      notes: "",
    };
    persist([ticket, ...reports]);
    return ticket;
  }

  function updateReport(id, changes) {
    const now = new Date().toISOString();
    const next = reports.map(r => {
      if (r.id !== id) return r;
      const statusChanged = changes.status && changes.status !== r.status;
      const history = statusChanged ? [...(r.history || []), { status: changes.status, at: now, note: `Status updated to ${changes.status}` }] : r.history;
      return {
        ...r, ...changes, updatedAt: now,
        resolvedAt: changes.status === "Resolved" ? (r.resolvedAt || now) : (changes.status ? undefined : r.resolvedAt),
        history,
      };
    });
    persist(next);
    setSelected(next.find(r => r.id === id));
  }

  function resetDemo() {
    if (window.confirm("Reset all reports to the original demo data? This removes reports created in this browser.")) {
      const data = resetReports(); setReports(data); setSelected(null);
    }
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Activity size={22}/></div><div><b>HOSTELPULSE</b><small>CAMPUS ISSUE INTELLIGENCE</small></div></div>
      <div className="workspace"><span className="avatar">N</span><div><b>Northstar Campus</b><small>Demo workspace</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      {NAV.map(([key, Icon, label]) => <button key={key} className={`nav-item ${view === key ? "active" : ""}`} onClick={() => { setView(key); setMobileNav(false); }}><Icon size={18}/>{label}{key === "management" && <span className="nav-count">{analytics.pending + analytics.acknowledged + analytics.inProgress}</span>}</button>)}
      <div className="nav-label second">TOOLS</div>
      <button className="nav-item" onClick={() => setShowForm(true)}><Plus size={18}/> Submit issue</button>
      <button className="nav-item" onClick={resetDemo}><RotateCcw size={18}/> Reset demo data</button>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><div><b>Local-first privacy</b><small>No APIs or personal data</small></div></div><div className="profile"><div className="profile-avatar">HP</div><div><b>Campus operations</b><small>Local demo mode</small></div><span className="online-dot"/></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu size={20}/></button><div className="crumb">Northstar Campus <span>/</span><b>{NAV.find(n => n[0] === view)?.[2]}</b></div><div className="top-actions"><span className="live"><i/> LOCAL ENGINE ONLINE</span><button className="icon-btn" title="Notifications"><Bell size={18}/></button><button className="primary-btn" onClick={() => setShowForm(true)}><Plus size={16}/> New report</button></div></header>
      <div className="content">
        <PageHeader view={view} onReport={() => setShowForm(true)}/>
        {view === "overview" && <Dashboard analytics={analytics} reports={reports} onSelect={setSelected} onManage={() => setView("management")}/>}
        {view === "management" && <Management reports={reports} onSelect={setSelected} onReport={() => setShowForm(true)}/>}
        {view === "student" && <StudentView reports={reports} onReport={() => setShowForm(true)} onSelect={setSelected}/>}
        {view === "insights" && <Insights analytics={analytics} reports={reports}/>}
        <footer><span>HOSTELPULSE · CAMPUS ISSUE INTELLIGENCE</span><span>Local heuristic engine · Human-verified action</span></footer>
      </div>
    </main>
    {showForm && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowForm(false)}><ReportForm reports={reports} onSubmit={createReport} onClose={() => { setShowForm(false); setView("student"); }}/></div>}
    {selected && <ReportDetail report={selected} onClose={() => setSelected(null)} onUpdate={updateReport}/>}
  </div>;
}

function PageHeader({ view, onReport }) {
  const copy = {
    overview: ["Campus operations overview", "A live, data-derived view of issues across your campus."],
    management: ["Issue management", "Search, triage, assign and resolve reports from one workspace."],
    student: ["Student reporting", "Submit and track campus issues with local, explainable triage."],
    insights: ["Recurring issue intelligence", "Turn stored reports into preventive campus actions."],
  };
  return <div className="welcome"><div><div className="eyebrow"><span className="pulse-dot"/> DEMO MODE · LOCAL DATA</div><h1>{copy[view][0]}</h1><p>{copy[view][1]}</p></div>{view === "student" && <button className="primary-btn" onClick={onReport}><Plus size={16}/> Report an issue</button>}</div>;
}

function Dashboard({ analytics: a, reports, onSelect, onManage }) {
  const cards = [
    ["Total reports", a.total, "All stored reports", ClipboardList, "blue"],
    ["Pending", a.pending, "Awaiting acknowledgement", Clock3, "amber"],
    ["In progress", a.inProgress, "Active campus work", TrendingUp, "violet"],
    ["Resolved", a.resolved, "Closed reports", ShieldCheck, "green"],
  ];
  return <>
    <div className="stat-grid">{cards.map(([label,value,note,Icon,tone]) => <div className="stat-card" key={label}><div className={`stat-icon ${tone}`}><Icon size={17}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>)}</div>
    <div className="metric-row"><Metric label="Resolution rate" value={`${a.resolutionRate}%`}/><Metric label="Critical unresolved" value={a.critical}/><Metric label="Avg. resolution" value={`${a.avgResolution.toFixed(1)} days`}/><Metric label="High-priority clusters" value={a.highClusters}/></div>
    <div className="dashboard-grid">
      <section className="panel wide"><div className="panel-head"><div><b>Recent reports</b><small>Latest stored submissions</small></div><button className="text-btn" onClick={onManage}>View all <span>→</span></button></div><ReportTable rows={reports.slice(0, 6)} onSelect={onSelect}/></section>
      <section className="panel"><div className="panel-head"><div><b>Priority distribution</b><small>All stored reports</small></div><BarChart3 size={18}/></div><BarList data={a.priorities} colors={{Critical:"#ef8291",High:"#edaa72",Medium:"#dcc57a",Low:"#67c5c2"}}/></section>
      <section className="panel"><div className="panel-head"><div><b>Category distribution</b><small>Issue mix across campus</small></div></div><BarList data={a.categories}/></section>
      <section className="panel"><div className="panel-head"><div><b>Reports over time</b><small>Daily submission volume</small></div></div><div className="mini-chart">{Object.entries(a.overTime).map(([day,n]) => <div key={day}><i style={{height:`${Math.max(10,n/Math.max(...Object.values(a.overTime))*100)}%`}}/><span>{day.slice(5)}</span></div>)}</div></section>
      <section className="panel"><div className="panel-head"><div><b>Department workload</b><small>Assigned report volume</small></div></div><BarList data={a.departments}/></section>
    </div>
  </>;
}

function Metric({ label, value }) { return <div className="metric"><span>{label}</span><b>{value}</b></div>; }
function BarList({ data, colors = {} }) {
  const entries = Object.entries(data).sort((a,b) => b[1]-a[1]);
  const max = Math.max(...entries.map(e => e[1]), 1);
  return <div className="bar-list">{entries.map(([name,n]) => <div className="bar-row" key={name}><span>{name}</span><div className="bar-track"><i style={{width:`${n/max*100}%`,background:colors[name]}}/></div><b>{n}</b></div>)}</div>;
}

function Management({ reports, onSelect, onReport }) {
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("All");
  const [priority,setPriority] = useState("All");
  const [status,setStatus] = useState("All");
  const [date,setDate] = useState("");
  const [sort,setSort] = useState("newest");
  const visible = useMemo(() => reports.filter(r =>
    (r.title+" "+r.id+" "+r.locationText+" "+r.description).toLowerCase().includes(query.toLowerCase()) &&
    (category==="All"||r.category===category)&&(priority==="All"||r.priority===priority)&&(status==="All"||r.status===status)&&
    (!date||new Date(r.createdAt).toISOString().slice(0,10)>=date)
  ).sort((a,b) => sort==="oldest"?new Date(a.createdAt)-new Date(b.createdAt):sort==="priority"?["Critical","High","Medium","Low"].indexOf(a.priority)-["Critical","High","Medium","Low"].indexOf(b.priority):new Date(b.createdAt)-new Date(a.createdAt)), [reports,query,category,priority,status,date,sort]);
  return <section className="panel"><div className="panel-head"><div><b>All issue reports</b><small>{visible.length} matching reports</small></div><button className="primary-btn" onClick={onReport}><Plus size={15}/> New report</button></div>
    <div className="table-tools management-tools"><div className="searchbox"><Search size={16}/><input placeholder="Search title, ID or location..." value={query} onChange={e=>setQuery(e.target.value)}/></div><SelectIcon icon={<Filter size={15}/>} value={category} onChange={setCategory} options={["All","Plumbing","Electrical","Internet","Cleaning","Safety","Facilities","Food and Mess","Security","Other"]}/><SelectIcon value={priority} onChange={setPriority} options={["All","Critical","High","Medium","Low"]}/><SelectIcon value={status} onChange={setStatus} options={["All","Submitted","Acknowledged","In Progress","Resolved"]}/><input className="date-filter" type="date" value={date} onChange={e=>setDate(e.target.value)}/><select className="sort-filter" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="priority">Priority</option></select></div>
    <ReportTable rows={visible} onSelect={onSelect}/>
  </section>;
}

function SelectIcon({ icon, value, onChange, options }) { return <div className="filter-wrap">{icon}<select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o => <option key={o}>{o}</option>)}</select></div>; }

function StudentView({ reports, onReport, onSelect }) {
  const mine = reports.filter(r => r.anonymous || r.reporter);
  return <section className="panel"><div className="panel-head"><div><b>My submitted reports</b><small>Reports created in this browser · anonymous identity is protected</small></div><button className="primary-btn" onClick={onReport}><Plus size={15}/> New report</button></div>{mine.length ? <ReportTable rows={mine} onSelect={onSelect}/> : <div className="empty-state"><ClipboardList size={28}/><b>No reports yet</b><span>Submit an issue to begin tracking it.</span></div>}</section>;
}

function Insights({ analytics: a, reports }) {
  const repeated = reports.reduce((acc,r) => { const key=`${r.location?.block||"Unspecified"} · ${r.category}`; acc[key]=(acc[key]||0)+1; return acc; }, {});
  const repeatedRows=Object.entries(repeated).filter(([,n])=>n>1).sort((x,y)=>y[1]-x[1]);
  return <div className="insight-layout">
    <section className="panel insight-feature"><div className="insight-icon"><Sparkles size={25}/></div><span className="eyebrow">LOCAL RECURRENCE ANALYSIS</span><h2>Prevent repeated campus failures</h2><p>These findings are calculated from the report records currently stored in this browser.</p><div className="insight-stats"><div><small>MOST PROBLEMATIC BLOCK</small><b>{a.topLocation[0]}</b><span>{a.topLocation[1]} reports</span></div><div><small>TOP CATEGORY</small><b>{a.topCategory[0]}</b><span>{a.topCategory[1]} reports</span></div><div><small>REPEATED LOCATION/CATEGORY PAIRS</small><b>{repeatedRows.length}</b><span>Two or more reports</span></div></div></section>
    <section className="panel"><div className="panel-head"><div><b>Repeated complaint clusters</b><small>Actual stored location/category combinations</small></div></div>{repeatedRows.length ? repeatedRows.map(([key,n]) => <div className="cluster-row" key={key}><div><b>{key}</b><span>{n} reports in this cluster</span></div><span className="soft-tag">RECURRING</span></div>) : <div className="empty-state">No repeated clusters yet.</div>}</section>
    <section className="panel"><div className="panel-head"><div><b>Preventive actions</b><small>Suggested from current patterns</small></div></div><div className="action-suggestions"><div><span>01</span><p><b>Prioritize {a.topLocation[0]}</b><small>Schedule a block-wide inspection because it has the highest report volume.</small></p></div><div><span>02</span><p><b>Review {a.topCategory[0]} processes</b><small>Audit the top category and inspect related assets before failures recur.</small></p></div><div><span>03</span><p><b>Clear {a.highClusters} high-priority clusters</b><small>Assign responsible teams and verify resolution to prevent escalation.</small></p></div></div></section>
  </div>;
}

function ReportTable({ rows, onSelect }) {
  return <div className="table-scroll"><table><thead><tr><th>ISSUE</th><th>CATEGORY</th><th>PRIORITY</th><th>LOCATION</th><th>STATUS</th><th></th></tr></thead><tbody>{rows.map(r => <tr key={r.id} onClick={() => onSelect(r)}><td><div className="issue-title">{r.title}</div><small>{r.id} · {new Date(r.createdAt).toLocaleDateString()}</small></td><td><span className="category-tag">{r.category}</span></td><td><span className={`priority-pill ${r.priority.toLowerCase()}`}>{r.priority}</span></td><td className="location-cell">{r.locationText}</td><td><span className={`status ${r.status.toLowerCase().replaceAll(" ","-")}`}><i/>{r.status}</span></td><td>→</td></tr>)}</tbody></table></div>;
}
