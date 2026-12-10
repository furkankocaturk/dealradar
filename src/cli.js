import { readJson, writeJson } from './utils.js';
import { fetchSource } from './sources.js';
import { buildSummary, printReport } from './report.js';
import { checkSourceHealth, summarizeSourceHealth, printSourceHealth } from './health.js';
import { mergeDatasets, normalizeDataset } from './pipeline.js';

const command = process.argv[2] || 'report';
const sources = await readJson('data/sources.json');
const watchlists = await readJson('data/watchlists.json');

async function collectDeals() {
  const collected = [];
  for (const source of sources.filter((item) => item.type !== 'disabled' && item.active !== false)) {
    try {
      const deals = await fetchSource(source);
      collected.push(...deals);
      console.log(`TAMAM ${source.name}: ${deals.length}`);
    } catch (error) {
      console.warn(`UYARI ${source.name}: ${error.message}`);
    }
  }
  return normalizeDataset(collected, watchlists);
}

async function readDealFile(path) {
  try {
    const data = await readJson(path);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

if (command === 'fetch' || command === 'build:data') {
  const [existing, fetched, sample] = await Promise.all([
    readDealFile('data/deals.json'),
    collectDeals(),
    readDealFile('data/sample-deals.json')
  ]);
  const incoming = fetched.length ? fetched : (existing.length ? [] : normalizeDataset(sample, watchlists));
  const finalDeals = mergeDatasets(existing, incoming, watchlists);
  if (!finalDeals.length) throw new Error('Kaydedilecek fırsat bulunamadı; mevcut veri korunuyor.');
  await writeJson('data/deals.json', finalDeals);
  await writeJson('data/summary.json', buildSummary(finalDeals));
  console.log(`Kaydedildi: ${finalDeals.length} fırsat data/deals.json dosyasına yazıldı (${fetched.length} yeni kaynak kaydı).`);
} else if (command === 'health') {
  const health = await checkSourceHealth(sources);
  const summary = summarizeSourceHealth(health);
  await writeJson('data/source-health.json', summary);
  printSourceHealth(summary);
} else if (command === 'report') {
  const [deals, sample] = await Promise.all([
    readDealFile('data/deals.json'),
    readDealFile('data/sample-deals.json')
  ]);
  const normalized = normalizeDataset(deals.length ? deals : sample, watchlists);
  printReport(buildSummary(normalized));
} else {
  console.error(`Bilinmeyen komut: ${command}`);
  process.exit(1);
}
