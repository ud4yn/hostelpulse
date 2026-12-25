import React, { useState } from "react";
import { AlertTriangle, Clock3, History, Sparkles, X } from "lucide-react";
import { CATEGORIES } from "../intelligence.js";

export default function ReportDetail({ report, onClose, onUpdate }) {
  const [status, setStatus] = useState(report.status);
  const [department, setDepartment] = useState(report.assignedDepartment || report.department);
  const [note, setNote] = useState(report.notes || "");
  const update = () => onUpdate(report.id, { status, assignedDepartment: department, notes: note });
  return <div className="drawer-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><aside className="drawer">
    <div className="drawer-top"><span className="soft-tag">{report.id}</span><button className="icon-btn" onClick={onClose}><X size={19}/></button></div>
    <span className={`priority-pill ${report.priority.toLowerCase()}`}>{report.priority} priority</span>
    <h2>{report.title}</h2><p className="drawer-summary">{report.description}</p>
    <div className="detail-meta"><span>{report.category}</span><span>{report.locationText}</span><span>{new Date(report.createdAt).toLocaleString()}</span></div>
    <div className="drawer-section"><h3><Sparkles size={16}/> Explainable local analysis</h3><p><b>Reason:</b> {report.reason}</p><p><b>Matched keywords:</b> {report.matchedKeywords?.join(", ") || "No strong match"}</p><p><b>Confidence:</b> {report.confidence}% heuristic estimate</p></div>
    <div className="drawer-section"><h3>Recommended action plan</h3>{report.actionPlan?.map((a, i) => <div className="action-line" key={i}><span>{i + 1}</span>{a}</div>)}</div>
    <div className="safety-box"><AlertTriangle size={17}/><p><b>Safety guidance</b><br/>{report.safetyNote}</p></div>
    <div className="drawer-section"><h3>Manage report</h3><label>Status<select value={status} onChange={e => setStatus(e.target.value)}>{["Submitted","Acknowledged","In Progress","Resolved"].map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Department<select value={department} onChange={e => setDepartment(e.target.value)}>{["Maintenance","Electrical","IT Support","Housekeeping","Campus Security","Mess Operations","Campus Operations"].map(d => <option key={d}>{d}</option>)}</select></label>
      <label>Administrator notes<textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Add resolution or assignment notes"/></label><button className="primary-btn" onClick={update}>Save changes</button>
    </div>
    <div className="drawer-section"><h3><History size={16}/> Report history</h3>{report.history?.map((h,i) => <div className="history-line" key={i}><Clock3 size={13}/><div><b>{h.status}</b><span>{new Date(h.at).toLocaleString()} · {h.note}</span></div></div>)}</div>
  </aside></div>;
}
