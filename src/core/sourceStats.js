export function summarizeSources(sources) {
  const stats = { total: sources.length, active: 0, degraded: 0, inactive: 0, byType: {} };
  for (const source of sources) {
    const status = source.status ?? 'inactive';
    if (status === 'active') stats.active += 1;
    else if (status === 'degraded') stats.degraded += 1;
    else stats.inactive += 1;

    const type = source.type ?? 'unknown';
    stats.byType[type] = (stats.byType[type] ?? 0) + 1;
  }
  return stats;
}
