import { readJson, writeJson, dedupeDeals } from './utils.js';
import { fetchSource } from './sources.js';
import { scoreDeal } from './score.js';
import { buildSummary, printReport } from './report.js';

const command = process.argv[2] || 'report';
const sources = await readJson('data/sources.json');
const watchlist = await readJson('data/watchlist.json');

async function collectDeals() {
  const collected = [];
  for (const source of sources.filter(s => s.type !== 'disabled')) {
    try {
      const deals = await fetchSource(source, watchlist);
      collected.push(...deals);
      console.log(`OK ${source.name}: ${deals.length}`);
    } catch (error) {
      console.warn(`WARN ${source.name}: ${error.message}`);
    }
  }
  return dedupeDeals(collected).map(deal => scoreDeal(deal, watchlist)).sort((a, b) => b.score - a.score);
}

if (command === 'fetch' || command === 'build:data') {
  const deals = await collectDeals();
  await writeJson('data/deals.json', deals);
  await writeJson('data/summary.json', buildSummary(deals));
  console.log(`Saved ${deals.length} deals to data/deals.json`);
} else if (command === 'report') {
  let deals;
  try {
    deals = await readJson('data/deals.json');
  } catch {
    deals = (await readJson('data/sample-deals.json')).map(deal => scoreDeal(deal, watchlist));
  }
  printReport(buildSummary(deals));
} else {
  console.error(`Unknown command: ${command}`);
  process.exit(1);
}
