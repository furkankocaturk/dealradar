export function buildSummary(deals) {
  const bySource = Object.groupBy(deals, deal => deal.sourceName || 'Unknown');
  const byCategory = Object.groupBy(deals, deal => deal.category || 'Other');
  return {
    generatedAt: new Date().toISOString(),
    totalDeals: deals.length,
    hotDeals: deals.filter(deal => deal.score >= 60).length,
    sources: Object.fromEntries(Object.entries(bySource).map(([k, v]) => [k, v.length])),
    categories: Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, v.length])),
    topDeals: [...deals].sort((a, b) => b.score - a.score).slice(0, 10)
  };
}

export function printReport(summary) {
  console.log(`DealRadar report - ${summary.generatedAt}`);
  console.log(`Total deals: ${summary.totalDeals}`);
  console.log(`Hot deals: ${summary.hotDeals}`);
  console.log('\nTop deals:');
  for (const deal of summary.topDeals) {
    console.log(`- [${deal.score}/100] ${deal.title}`);
    console.log(`  ${deal.sourceName} | ${deal.price ? deal.price + ' TRY' : 'price n/a'} | ${deal.url}`);
  }
}
