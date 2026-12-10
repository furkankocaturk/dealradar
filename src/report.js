export function buildSummary(deals) {
  const bySource = Object.groupBy(deals, deal => deal.sourceName || 'Bilinmiyor');
  const byCategory = Object.groupBy(deals, deal => deal.category || 'Diğer');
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
  console.log(`Fırsat Radarı raporu - ${summary.generatedAt}`);
  console.log(`Toplam fırsat: ${summary.totalDeals}`);
  console.log(`Sıcak fırsat: ${summary.hotDeals}`);
  console.log('\nEn iyi fırsatlar:');
  for (const deal of summary.topDeals) {
    console.log(`- [${deal.score}/100] ${deal.title}`);
    console.log(`  ${deal.sourceName} | ${deal.price ? deal.price + ' TL' : 'fiyat yok'} | ${deal.url}`);
    if (Array.isArray(deal.reasons) && deal.reasons.length) {
      for (const reason of deal.reasons) {
        console.log(`  · ${reason}`);
      }
    }
  }
}
