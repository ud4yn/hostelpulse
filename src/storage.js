import { sampleReports } from "./data/sampleReports.js";

export const STORAGE_KEY = "hostelpulse.reports.v2";

const validStatus = status => ["Submitted", "Acknowledged", "In Progress", "Resolved"].includes(status);
const valid = r => r && typeof r.id === "string" && typeof r.title === "string" && validStatus(r.status) &&
  typeof r.category === "string" && typeof r.priority === "string" && typeof r.createdAt === "string";

export function loadReports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sampleReports.map(r => ({ ...r }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Invalid report list");
    const clean = parsed.filter(valid);
    return clean.length === parsed.length ? clean : clean;
  } catch {
    return sampleReports.map(r => ({ ...r }));
  }
}

export function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

export function resetReports() {
  localStorage.removeItem(STORAGE_KEY);
  return sampleReports.map(r => ({ ...r }));
}

export function createReportId(reports) {
  const max = reports.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, "")) || 0), 1000);
  return `HP-${max + 1}`;
}
