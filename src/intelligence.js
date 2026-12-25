export const CATEGORIES = ["Plumbing", "Electrical", "Internet", "Cleaning", "Safety", "Facilities", "Food and Mess", "Security", "Other"];

export const CATEGORY_RULES = {
  Plumbing: { department: "Maintenance", keywords: { water: 3, leak: 4, leakage: 4, pipe: 3, tap: 2, drain: 3, toilet: 3, bathroom: 2, "hot water": 3, flooding: 4, ceiling: 2 }, action: ["Inspect the affected pipe or fixture.", "Isolate the source and stop water damage.", "Repair and verify the area is dry."], tags: ["plumbing", "water", "maintenance"] },
  Electrical: { department: "Electrical", keywords: { wire: 4, wiring: 4, socket: 3, power: 2, electricity: 3, electrical: 3, spark: 4, shock: 4, fuse: 3, light: 2, switch: 2 }, action: ["Keep people away from the affected electrical area.", "Have an electrician inspect the circuit.", "Restore power only after safety verification."], tags: ["electrical", "power", "safety"] },
  Internet: { department: "IT Support", keywords: { wifi: 4, "wi-fi": 4, internet: 4, network: 3, router: 3, connection: 3, ethernet: 3, bandwidth: 2, offline: 3 }, action: ["Check the access point and upstream link.", "Test nearby locations for scope.", "Restore service and confirm connectivity."], tags: ["internet", "network", "connectivity"] },
  Cleaning: { department: "Housekeeping", keywords: { garbage: 4, waste: 4, dirty: 3, cleaning: 3, clean: 2, smell: 2, bin: 3, overflowing: 3, sanitation: 3, mop: 2 }, action: ["Remove waste and clean the affected area.", "Sanitize the location.", "Review collection or cleaning frequency."], tags: ["cleaning", "sanitation", "housekeeping"] },
  Safety: { department: "Campus Security", keywords: { fire: 5, smoke: 5, injury: 4, unsafe: 3, harassment: 4, violence: 4, accident: 4, emergency: 4, fight: 3, danger: 3 }, action: ["Protect people from immediate danger.", "Contact campus emergency support.", "Document and inspect the area before reopening."], tags: ["safety", "emergency", "campus"] },
  Facilities: { department: "Maintenance", keywords: { furniture: 3, bench: 3, chair: 3, table: 3, door: 3, window: 3, broken: 3, lift: 3, staircase: 3, room: 2, bed: 3 }, action: ["Restrict use of the damaged facility.", "Inspect and repair or replace it.", "Verify the area is safe for use."], tags: ["facility", "maintenance", "repair"] },
  "Food and Mess": { department: "Mess Operations", keywords: { food: 4, mess: 4, meal: 3, dining: 3, kitchen: 3, cold: 2, stale: 4, hygiene: 3, insect: 4, rotten: 4, canteen: 3 }, action: ["Stop service of the affected food.", "Inspect storage, temperature and hygiene.", "Review the meal preparation process."], tags: ["mess", "food", "hygiene"] },
  Security: { department: "Campus Security", keywords: { security: 4, gate: 3, theft: 4, stranger: 3, access: 3, lock: 3, entrance: 2, night: 2, dark: 3, suspicious: 4 }, action: ["Review the area and current access controls.", "Increase patrol or temporary protection.", "Verify the security issue is resolved."], tags: ["security", "access", "campus"] },
  Other: { department: "Campus Operations", keywords: { issue: 1, problem: 1, complaint: 1, campus: 1, hostel: 1 }, action: ["Review the report for missing context.", "Route it to the most suitable campus team.", "Follow up with the reporter if needed."], tags: ["campus", "review", "other"] },
};

const normalize = text => text.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
const tokens = text => new Set(normalize(text).split(" ").filter(t => t.length > 2));

export function analyzeComplaint({ title = "", description = "", category = "", location = "" }) {
  const text = normalize(`${title} ${description}`);
  const scores = {};
  for (const cat of CATEGORIES) {
    scores[cat] = 0;
    for (const [word, weight] of Object.entries(CATEGORY_RULES[cat].keywords)) {
      if (text.includes(word)) scores[cat] += weight;
    }
  }
  const selected = category && CATEGORIES.includes(category) ? category : CATEGORIES.reduce((a, b) => scores[a] >= scores[b] ? a : b, "Other");
  const rule = CATEGORY_RULES[selected];
  const matched = Object.keys(rule.keywords).filter(w => text.includes(w));
  const maxScore = scores[selected];
  const confidence = Math.min(96, 55 + Math.min(30, maxScore * 4) + (matched.length > 1 ? 8 : 0));
  const critical = /fire|smoke|visible flame|live wire|exposed live|electrocut|serious injury|violent attack/.test(text);
  const high = critical || (/continuous|constantly|flood|overflow/.test(text) && /leak|water|slipper|wet/.test(text)) || /gas leak|sparking|electric shock|blood|harassment|unsafe at night/.test(text);
  const medium = /broken|not working|blocked|overflow|flicker|cold food|no hot water|unavailable|offline|dark/.test(text);
  const priority = critical ? "Critical" : high ? "High" : medium ? "Medium" : "Low";
  const reason = critical ? "Immediate danger indicators were found, so the report was rated Critical." :
    high ? "Contextual risk indicators suggest a high-priority safety or infrastructure issue." :
    medium ? "The report describes a functional failure or moderate inconvenience." :
    "No strong emergency or high-risk context was found; the report was rated Low.";
  const safetyNote = critical ? "Potential immediate danger. Keep away from the area and contact campus emergency support directly." :
    selected === "Electrical" ? "Do not touch wires, sockets or electrical panels. Keep others away." :
    selected === "Plumbing" ? "Avoid wet or flooded areas and report any electrical exposure nearby." :
    selected === "Food and Mess" ? "Do not consume food that appears spoiled or unsafe." :
    "No immediate safety concern was identified, but campus staff should verify the report.";
  return {
    category: selected, priority, department: rule.department, confidence, matchedKeywords: matched,
    reason, actionPlan: rule.action, safetyNote, tags: rule.tags,
    title: title.trim().slice(0, 80) || `${selected} issue at ${location || "campus"}`,
  };
}

export function findDuplicates(reports, input) {
  const candidate = normalize(`${input.title} ${input.description}`);
  const candidateTokens = tokens(candidate);
  const location = normalize(input.location || "");
  return reports.filter(r => r.status !== "Resolved").map(r => {
    const text = normalize(`${r.title} ${r.description}`);
    const a = candidateTokens, b = tokens(text);
    const intersection = [...a].filter(x => b.has(x)).length;
    const union = new Set([...a, ...b]).size;
    const jaccard = union ? intersection / union : 0;
    const sameCategory = r.category === input.category;
    const storedLocation = r.locationText || [r.location?.block, r.location?.floor, r.location?.area].filter(Boolean).join(" · ");
    const sameLocation = location && normalize(storedLocation).includes(location);
    const score = jaccard * 0.65 + (sameCategory ? .2 : 0) + (sameLocation ? .15 : 0);
    return { report: r, score };
  }).filter(x => x.score >= .38).sort((a, b) => b.score - a.score).slice(0, 3);
}
