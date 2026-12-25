import React, { useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowUpRight, BarChart3, Bell, Building2,
  CalendarDays, CheckCircle2, ChevronDown, ClipboardList, Clock3,
  Filter, LayoutDashboard, Menu, Plus, RotateCcw, Search, Settings,
  ShieldCheck, Sparkles, TrendingUp, UserRound, X
} from "lucide-react";
import ReportForm from "./components/ReportForm.jsx";
import ReportDetail from "./components/ReportDetail.jsx";
import { calculateAnalytics } from "./analytics.js";
import { createReportId, loadReports, resetReports, saveReports } from "./storage.js";

const NAV = [
  ["overview", LayoutDashboard, "Overview"],
  ["management", ClipboardList, "All Issues"],
  ["student", Plus, "Submit Issue"],
  ["analytics", BarChart3, "Analytics"],
  ["departments", Building2, "Departments"],
  ["settings", Settings, "Settings"],
];

export default function App() {
  const [reports, setReports] = useState(loadReports);
  const [view, setView] = useState("overview");
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [toast, setToast] = useState("");
  const analytics = useMemo(() => calculateAnalytics(reports), [reports]);
  const persist = rows => { setReports(rows); saveReports(rows); };
  const notify = message => { setToast(message); window.setTimeout(() => setToast(""), 2600); };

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
    notify(`${ticket.id} created successfully`);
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
    notify("Report updated");
  }

  function resetDemo() {
    if (window.confirm("Reset all reports to the original demo data? This removes reports created in this browser.")) {
      setReports(resetReports()); setSelected(null); notify("Demo data restored");
    }
  }

  function navigate(key) {
    setView(key); setMobileNav(false);
    if (key === "student") setShowForm(true);
  }

  function runGlobalSearch(e) {
    e.preventDefault();
    setView("management");
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Activity size={21}/></div><div><b>HOSTELPULSE</b><small>Campus Operations</small></div></div>
      <div className="workspace"><span className="workspace-avatar">N</span><div><b>Northstar Campus</b><small>Demo workspace</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{NAV.map(([key, Icon, label]) => <button key={key} className={`nav-item ${view === key ? "active" : ""}`} onClick={() => navigate(key)}><Icon size={18}/><span>{label}</span>{key === "management" && <b className="nav-count">{analytics.pending + analytics.acknowledged + analytics.inProgress}</b>}</button>)}</nav>
      <div className="sidebar-footer"><div className="local-status"><ShieldCheck size={16}/><div><b>Local-first workspace</b><small>No external APIs</small></div></div><div className="profile"><span>HP</span><div><b>Campus Operations</b><small>Administrator</small></div><i/></div></div>
    </aside>
    {mobileNav && <button className="nav-overlay" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <main className="main">
      <header className="topbar">
        <button className="icon-btn mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu size={20}/></button>
        <div className="breadcrumb">Northstar Campus <span>/</span><b>{NAV.find(n => n[0] === view)?.[2]}</b></div>
        <form className="global-search" onSubmit={runGlobalSearch}><Search size={16}/><input value={globalQuery} onChange={e => setGlobalQuery(e.target.value)} placeholder="Search issues, IDs or locations"/><kbd>⌘ K</kbd></form>
        <div className="top-actions"><span className="date-chip"><CalendarDays size={15}/>{new Date().toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span><button className="icon-btn notification" onClick={() => notify(`${analytics.critical} critical issues require attention`)}><Bell size={18}/><i/></button><button className="profile-button" onClick={() => setView("settings")}><span>CA</span><div><b>Campus Admin</b><small>Operations</small></div></button></div>
      </header>
      <div className="content">
        <PageHeader view={view} onReport={() => setShowForm(true)} analytics={analytics}/>
        {view === "overview" && <Dashboard analytics={analytics} reports={reports} onSelect={setSelected} onManage={() => setView("management")}/>}
        {view === "management" && <Management reports={reports} onSelect={setSelected} onReport={() => setShowForm(true)} initialQuery={globalQuery}/>}
        {view === "student" && <StudentView reports={reports} onReport={() => setShowForm(true)} onSelect={setSelected}/>}
        {view === "analytics" && <AnalyticsPage analytics={analytics}/>}
        {view === "departments" && <DepartmentsPage reports={reports} analytics={analytics}/>}
        {view === "settings" && <SettingsPage onReset={resetDemo}/>}
        <footer><span>HOSTELPULSE · CAMPUS OPERATIONS</span><span>Local intelligence · Human-verified action</span></footer>
      </div>
    </main>
    {showForm && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowForm(false)}><ReportForm reports={reports} onSubmit={createReport} onClose={() => { setShowForm(false); setView("student"); }}/></div>}
    {selected && <ReportDetail report={selected} reports={reports} onClose={() => setSelected(null)} onUpdate={updateReport}/>}
    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}<button onClick={() => setToast("")}><X size={14}/></button></div>}
  </div>;
}

function PageHeader({ view, onReport, analytics }) {
  const copy = {
    overview: ["Good afternoon", "Here's what's happening across your campus."],
    management: ["All Issues", "Search, triage and manage every campus report."],
    student: ["Submit Issue", "Create a report and follow its progress."],
    analytics: ["Analytics", "A clear view of performance, patterns and campus demand."],
    departments: ["Departments", "Monitor ownership and workload across campus teams."],
    settings: ["Settings", "Manage workspace preferences and demonstration data."],
  };
  return <div className="page-header"><div><span className="page-kicker"><i/> LIVE CAMPUS WORKSPACE</span><h1>{copy[view][0]}</h1><p>{copy[view][1]}</p></div>{view === "overview" ? <div className="header-summary"><span><i/> {analytics.critical} critical issues</span><small>Updated from stored report data</small></div> : view === "student" ? <button className="primary-btn" onClick={onReport}><Plus size={16}/> New report</button> : null}</div>;
}

function Dashboard({ analytics: a, reports, onSelect, onManage }) {
  const cards = [
    ["Total Issues", a.total, "All stored reports", ClipboardList, "blue"],
    ["Awaiting Action", a.pending, "Submitted reports", Clock3, "amber"],
    ["In Progress", a.inProgress, "Active campus work", TrendingUp, "violet"],
    ["Resolved", a.resolved, "Closed reports", CheckCircle2, "green"],
    ["Critical Issues", a.critical, "Unresolved critical", AlertTriangle, "critical"],
  ];
  const repeated = getRepeated(reports);
  return <>
    <div className="stat-grid">{cards.map(([label,value,note,Icon,tone]) => <div className="stat-card" key={label}><div className={`stat-icon ${tone}`}><Icon size={18}/></div><div><span>{label}</span><b>{value}</b><small>{note}</small></div></div>)}</div>
    <div className="metric-row"><Metric label="Resolution rate" value={`${a.resolutionRate}%`} note={`${a.resolved} of ${a.total} resolved`}/><Metric label="Average resolution" value={`${a.avgResolution.toFixed(1)}d`} note="From report to resolution"/><Metric label="High-priority clusters" value={a.highClusters} note="Critical and high unresolved"/><Metric label="Repeated locations" value={a.repeated} note="Blocks with multiple reports"/></div>
    <div className="dashboard-grid">
      <section className="panel wide recent-panel"><div className="panel-head"><div><b>Recent issues</b><small>Latest reports requiring attention</small></div><button className="text-btn" onClick={onManage}>View all issues <ArrowUpRight size={15}/></button></div><ReportTable rows={reports.slice(0,6)} onSelect={onSelect}/></section>
      <section className="panel"><div className="panel-head"><div><b>Priority distribution</b><small>All stored reports</small></div><BarChart3 size={18}/></div><BarList data={a.priorities} colors={{Critical:"#B42332",High:"#A85A12",Medium:"#4055A3",Low:"#667085"}}/></section>
      <section className="panel"><div className="panel-head"><div><b>Category mix</b><small>Issue volume by category</small></div></div><BarList data={a.categories}/></section>
      <section className="panel"><div className="panel-head"><div><b>Reports over time</b><small>Daily submissions</small></div></div><TrendChart data={a.overTime}/></section>
      <section className="panel"><div className="panel-head"><div><b>Recurring issues</b><small>Repeated location/category pairs</small></div><Sparkles size={18}/></div>{repeated.length ? repeated.slice(0,4).map(([key,n]) => <div className="recurring-row" key={key}><div><b>{key}</b><span>{n} reports</span></div><span className="recurring-count">{n}×</span></div>) : <EmptyState icon={ClipboardList} title="No repeated issues" text="Recurring patterns will appear here."/>}</section>
    </div>
  </>;
}

function Metric({ label, value, note }) { return <div className="metric"><span>{label}</span><b>{value}</b><small>{note}</small></div>; }
function BarList({ data, colors = {} }) {
  const entries = Object.entries(data).sort((a,b) => b[1]-a[1]); const max=Math.max(...entries.map(e=>e[1]),1);
  return <div className="bar-list">{entries.map(([name,n]) => <div className="bar-row" key={name}><span>{name}</span><div className="bar-track" title={`${name}: ${n}`}><i style={{width:`${n/max*100}%`,background:colors[name]||"#6577E8"}}/></div><b>{n}</b></div>)}</div>;
}
function TrendChart({ data }) {
  const entries=Object.entries(data); const max=Math.max(...entries.map(e=>e[1]),1);
  return <div className="trend-chart">{entries.map(([day,n]) => <div key={day} title={`${day}: ${n} reports`}><i style={{height:`${Math.max(10,n/max*100)}%`}}/><span>{day.slice(5)}</span></div>)}</div>;
}
function getRepeated(reports) {
  const counts=reports.reduce((acc,r)=>{const key=`${r.location?.block||"Unspecified"} · ${r.category}`;acc[key]=(acc[key]||0)+1;return acc;},{});
  return Object.entries(counts).filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1]);
}

function Management({ reports, onSelect, onReport, initialQuery }) {
  const [query,setQuery] = useState(initialQuery||"");
  const [category,setCategory] = useState("All"); const [priority,setPriority]=useState("All"); const [status,setStatus]=useState("All"); const [date,setDate]=useState(""); const [sort,setSort]=useState("newest");
  const visible=useMemo(()=>reports.filter(r=>(r.title+" "+r.id+" "+r.locationText+" "+r.description).toLowerCase().includes(query.toLowerCase())&&(category==="All"||r.category===category)&&(priority==="All"||r.priority===priority)&&(status==="All"||r.status===status)&&  (!date||new Date(r.createdAt).toISOString().slice(0,10)===date)).sort((a,b)=>sort==="oldest"?new Date(a.createdAt)-new Date(b.createdAt):sort==="priority"?["Critical","High","Medium","Low"].indexOf(a.priority)-["Critical","High","Medium","Low"].indexOf(b.priority):new Date(b.createdAt)-new Date(a.createdAt)),[reports,query,category,priority,status,date,sort]);
  return <section className="panel management-panel"><div className="panel-head"><div><b>Issue registry</b><small>{visible.length} matching reports</small></div><button className="primary-btn" onClick={onReport}><Plus size={15}/> Create issue</button></div><div className="filter-bar"><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search title, report ID or location"/></div><SelectIcon icon={<Filter size={15}/>} value={category} onChange={setCategory} options={["All","Plumbing","Electrical","Internet","Cleaning","Safety","Facilities","Food and Mess","Security","Other"]}/><SelectIcon value={priority} onChange={setPriority} options={["All","Critical","High","Medium","Low"]}/><SelectIcon value={status} onChange={setStatus} options={["All","Submitted","Acknowledged","In Progress","Resolved"]}/><input className="date-filter" type="date" value={date} onChange={e=>setDate(e.target.value)}/><select className="sort-filter" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="priority">Priority</option></select></div>{visible.length?<ReportTable rows={visible} onSelect={onSelect}/>:<EmptyState icon={Search} title="No issues found" text="Try adjusting your search or filters."/>}</section>;
}
function SelectIcon({icon,value,onChange,options}) { return <div className="filter-wrap">{icon}<select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=> <option key={o}>{o}</option>)}</select></div>; }

function StudentView({ reports,onReport,onSelect }) {
  const mine=reports.filter(r=>r.anonymous||r.reporter);
  return <section className="panel"><div className="panel-head"><div><b>My report history</b><small>Reports created in this browser</small></div><button className="primary-btn" onClick={onReport}><Plus size={15}/> Submit issue</button></div>{mine.length?<ReportTable rows={mine} onSelect={onSelect}/>:<EmptyState icon={ClipboardList} title="No reports submitted" text="Your submitted issues and their status will appear here."/>}</section>;
}

function AnalyticsPage({analytics:a}) {
  return <><div className="analytics-kpis"><Metric label="Total reports" value={a.total} note="Stored in this browser"/><Metric label="Resolution rate" value={`${a.resolutionRate}%`} note={`${a.resolved} resolved reports`}/><Metric label="Average resolution" value={`${a.avgResolution.toFixed(1)} days`} note="Resolved report duration"/><Metric label="Critical unresolved" value={a.critical} note="Immediate attention"/></div><div className="analytics-grid"><section className="panel wide"><div className="panel-head"><div><b>Reports over time</b><small>Daily report submissions</small></div></div><TrendChart data={a.overTime}/></section><section className="panel"><div className="panel-head"><div><b>Priority breakdown</b><small>All reports</small></div></div><BarList data={a.priorities} colors={{Critical:"#B42332",High:"#A85A12",Medium:"#4055A3",Low:"#667085"}}/></section><section className="panel"><div className="panel-head"><div><b>Category breakdown</b><small>All reports</small></div></div><BarList data={a.categories}/></section><section className="panel"><div className="panel-head"><div><b>Reports by hostel block</b><small>Location distribution</small></div></div><BarList data={a.locations}/></section><section className="panel"><div className="panel-head"><div><b>Department workload</b><small>Assigned report volume</small></div></div><BarList data={a.departments}/></section></div></>;
}

function DepartmentsPage({reports,analytics:a}) {
  const departments=[...new Set(reports.map(r=>r.assignedDepartment||r.department||"Unassigned"))].sort();
  return <div className="department-grid">{departments.map(dept=>{const rows=reports.filter(r=>(r.assignedDepartment||r.department)==dept);const pending=rows.filter(r=>r.status==="Submitted").length;const progress=rows.filter(r=>r.status==="In Progress").length;const resolved=rows.filter(r=>r.status==="Resolved").length;const critical=rows.filter(r=>r.priority==="Critical"&&r.status!=="Resolved").length;return <section className="department-card" key={dept}><div className="department-head"><span><Building2 size={19}/></span><div><b>{dept}</b><small>{rows.length} assigned issues</small></div></div><div className="department-metrics"><div><b>{pending}</b><span>Pending</span></div><div><b>{progress}</b><span>In progress</span></div><div><b>{resolved}</b><span>Resolved</span></div><div className={critical?"critical-metric":""}><b>{critical}</b><span>Critical</span></div></div><div className="department-progress"><span>Resolution progress</span><b>{rows.length?Math.round(resolved/rows.length*100):0}%</b><i><em style={{width:`${rows.length?resolved/rows.length*100:0}%`}}/></i></div></section>;})}</div>;
}

function SettingsPage({onReset}) {
  return <div className="settings-layout"><section className="panel settings-card"><div className="settings-icon"><ShieldCheck size={20}/></div><div><b>Local-first data</b><p>Reports are stored only in this browser's LocalStorage. No account, API key or external service is required.</p></div></section><section className="panel settings-card danger"><div className="settings-icon"><RotateCcw size={20}/></div><div><b>Reset demonstration data</b><p>Restore the original sample reports and remove reports created in this browser.</p><button className="secondary-btn" onClick={onReset}>Reset demo data</button></div></section></div>;
}

function EmptyState({icon:Icon,title,text}) { return <div className="empty-state"><span><Icon size={22}/></span><b>{title}</b><small>{text}</small></div>; }

function ReportTable({rows,onSelect}) {
  return <div className="table-scroll"><table><thead><tr><th>REPORT</th><th>CATEGORY</th><th>LOCATION</th><th>PRIORITY</th><th>STATUS</th><th>DATE</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id} onClick={()=>onSelect(r)}><td><div className="issue-title">{r.title}</div><small>{r.id}</small></td><td><span className="category-tag">{r.category}</span></td><td className="location-cell">{r.locationText || [r.location?.block,r.location?.floor,r.location?.area].filter(Boolean).join(" · ")}</td><td><span className={`priority-pill ${r.priority.toLowerCase()}`}>{r.priority}</span></td><td><span className={`status ${r.status.toLowerCase().replaceAll(" ","-")}`}><i/>{r.status}</span></td><td className="date-cell">{new Date(r.createdAt).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</td><td><button className="row-action" aria-label={`Open ${r.id}`}><ArrowUpRight size={15}/></button></td></tr>)}</tbody></table></div>;
}
