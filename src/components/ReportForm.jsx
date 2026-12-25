import React, { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Check, ShieldCheck, Sparkles, X } from "lucide-react";
import { CATEGORIES, analyzeComplaint, findDuplicates } from "../intelligence.js";

export default function ReportForm({ reports, onSubmit, onClose }) {
  const [form, setForm] = useState({ title: "", description: "", block: "", floor: "", area: "", category: "", anonymous: true });
  const [submitted, setSubmitted] = useState(null);
  const [continueAnyway, setContinueAnyway] = useState(false);
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const analysis = useMemo(() => analyzeComplaint({ title: form.title, description: form.description, category: form.category, location: `${form.block} ${form.floor} ${form.area}` }), [form]);
  const locationText = [form.block, form.floor, form.area].filter(Boolean).join(" · ");
  const duplicates = useMemo(() => findDuplicates(reports, { title: form.title, description: form.description, category: analysis.category, location: locationText }), [reports, form, analysis.category, locationText]);
  const valid = form.title.trim().length >= 5 && form.description.trim().length >= 15 && form.block && form.floor && form.area;
  const blocked = duplicates.length && !continueAnyway;

  function submit(e) {
    e.preventDefault();
    if (!valid || blocked) return;
    const ticket = onSubmit({ ...form, locationText, analysis });
    setSubmitted(ticket);
  }

  if (submitted) return <div className="modal report-confirm">
    <div className="confirm-icon"><Check size={25}/></div>
    <span className="eyebrow">REPORT CREATED</span>
    <h2>Your issue has been submitted</h2>
    <p>Keep this report ID to track progress. Your report is stored only in this browser.</p>
    <div className="ticket-id">{submitted.id}</div>
    <div className="confirm-summary"><b>{submitted.title}</b><span>{submitted.category} · {submitted.priority} priority</span></div>
    <button className="primary-btn" onClick={onClose}>View my reports <ArrowRight size={15}/></button>
  </div>;

  return <div className="modal report-modal">
    <div className="modal-head"><div><span className="eyebrow">STUDENT REPORTING</span><h2>Report a campus issue</h2><p>Describe what happened. Local intelligence will suggest category and urgency.</p></div><button type="button" className="icon-btn" onClick={onClose}><X size={19}/></button></div>
    <form onSubmit={submit}>
      <div className="form-grid">
        <label className="span-2">Complaint title<input required minLength={5} maxLength={80} value={form.title} onChange={e => set("title", e.target.value)} placeholder="Short, specific issue title"/></label>
        <label className="span-2">Detailed description<textarea required minLength={15} maxLength={2000} value={form.description} onChange={e => set("description", e.target.value)} placeholder="Describe what happened, how long it has been happening and any safety risk."/></label>
        <div className="char-count">{form.description.length}/2000 characters</div>
        <label>Hostel block<input required value={form.block} onChange={e => set("block", e.target.value)} placeholder="e.g. Block B"/></label>
        <label>Floor<input required value={form.floor} onChange={e => set("floor", e.target.value)} placeholder="e.g. Floor 3"/></label>
        <label>Room or common area<input required value={form.area} onChange={e => set("area", e.target.value)} placeholder="e.g. Common washroom"/></label>
        <label>Category <small>(optional)</small><select value={form.category} onChange={e => set("category", e.target.value)}><option value="">Automatic detection</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
      </div>
      {(form.title || form.description) && <div className="analysis-preview">
        <div className="preview-title"><Sparkles size={16}/><b>Local analysis preview</b><span>Heuristic estimate, not a validated probability</span></div>
        <div className="preview-grid"><div><small>PREDICTED CATEGORY</small><b>{analysis.category}</b></div><div><small>PRIORITY</small><b className={`priority-text ${analysis.priority.toLowerCase()}`}>{analysis.priority}</b></div><div><small>CONFIDENCE</small><b>{analysis.confidence}%</b></div></div>
        <p><b>Why:</b> {analysis.reason}</p>
        <p><b>Matched:</b> {analysis.matchedKeywords.join(", ") || "No strong keyword match"}</p>
      </div>}
      {duplicates.length > 0 && <div className="duplicate-warning"><AlertTriangle size={18}/><div><b>Similar unresolved report found</b><p>{duplicates[0].report.id} · {duplicates[0].report.locationText} · {duplicates[0].report.status}</p><label><input type="checkbox" checked={continueAnyway} onChange={e => setContinueAnyway(e.target.checked)}/> This is a genuinely separate issue</label></div></div>}
      <label className="anonymous-check"><input type="checkbox" checked={form.anonymous} onChange={e => set("anonymous", e.target.checked)}/><ShieldCheck size={16}/><span><b>Submit anonymously</b><small>Anonymous reporters are never identified in the admin interface.</small></span></label>
      <button className="primary-btn submit-btn" disabled={!valid || blocked}>Create report <ArrowRight size={15}/></button>
      <p className="disclaimer">Local heuristic suggestions are preliminary. Campus staff must verify safety risks.</p>
    </form>
  </div>;
}
