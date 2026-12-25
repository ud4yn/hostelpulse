export const daysBetween = (start, end) => Math.max(0, (new Date(end) - new Date(start)) / 86400000);

export function calculateAnalytics(reports) {
  const unresolved = reports.filter(r => r.status !== "Resolved");
  const resolved = reports.filter(r => r.status === "Resolved");
  const avg = resolved.length ? resolved.reduce((sum, r) => sum + daysBetween(r.createdAt, r.resolvedAt || r.updatedAt), 0) / resolved.length : 0;
  const countBy = key => reports.reduce((acc, r) => ({ ...acc, [r[key]]: (acc[r[key]] || 0) + 1 }), {});
  const locationCounts = reports.reduce((acc, r) => {
    const block = r.location?.block || "Unspecified";
    acc[block] = (acc[block] || 0) + 1;
    return acc;
  }, {});
  const deptCounts = reports.reduce((acc, r) => {
    const dept = r.assignedDepartment || r.department || "Unassigned";
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});
  const categories = countBy("category");
  const priorities = countBy("priority");
  const top = obj => Object.entries(obj).sort((a, b) => b[1] - a[1])[0] || ["None", 0];
  const overTime = [...reports].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).reduce((acc, r) => {
    const day = new Date(r.createdAt).toISOString().slice(0, 10);
    acc[day] = (acc[day] || 0) + 1;
    return acc;
  }, {});
  const highClusters = unresolved.filter(r => ["Critical", "High"].includes(r.priority)).length;
  return {
    total: reports.length, pending: reports.filter(r => r.status === "Submitted").length,
    acknowledged: reports.filter(r => r.status === "Acknowledged").length,
    inProgress: reports.filter(r => r.status === "In Progress").length, resolved: resolved.length,
    critical: unresolved.filter(r => r.priority === "Critical").length,
    resolutionRate: reports.length ? Math.round(resolved.length / reports.length * 100) : 0,
    avgResolution: avg, categories, priorities, overTime, locations: locationCounts,
    departments: deptCounts, topLocation: top(locationCounts), topCategory: top(categories),
    repeated: Object.entries(locationCounts).filter(([, n]) => n > 1).length, highClusters,
  };
}
