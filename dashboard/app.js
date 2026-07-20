const dealsEl = document.querySelector('#deals');
const emptyEl = document.querySelector('#emptyState');
const searchEl = document.querySelector('#search');
const categoryEl = document.querySelector('#category');
const scoreFilterEl = document.querySelector('#scoreFilter');
const refreshBtn = document.querySelector('#refreshBtn');

let deals = await loadDeals();
deals = normalizeScores(deals).sort((a, b) => (b.score || 0) - (a.score || 0));

hydrateFilters();
render();

refreshBtn.addEventListener('click', () => location.reload());
searchEl.addEventListener('input', render);
categoryEl.addEventListener('change', render);
scoreFilterEl.addEventListener('change', render);

async function loadDeals() {
  const candidates = ['/data/deals.json', '/data/sample-deals.json'];
  for (const url of candidates) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) continue;
      const data = await response.json();
      if (Array.isArray(data) && data.length) return data;
    } catch {}
  }
  return [];
}

function normalizeScores(items) {
  return items.map((deal) => {
    const score = Number.isFinite(deal.score) ? deal.score : estimateScore(deal);
    return { ...deal, score, rating: deal.rating || rating(score) };
  });
}

function estimateScore(deal) {
  let score = deal.price ? 25 : 8;
  if (/kupon|kod|cashback|iade/i.test(deal.title || '')) score += 25;
  if (/ekran kartı|monitör|monitor|ram|ssd|laptop|telefon/i.test(deal.title || '')) score += 20;
  score += Math.round((deal.sourceTrust ?? 0.65) * 25);
  return Math.min(100, score);
}

function rating(score) {
  if (score >= 80) return 'Çok güçlü fırsat';
  if (score >= 60) return 'İyi fırsat';
  if (score >= 40) return 'İzlenebilir';
  return 'Zayıf sinyal';
}

function hydrateFilters() {
  for (const category of [...new Set(deals.map(d => d.category || 'Other'))].sort()) {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    categoryEl.append(option);
  }
}

function render() {
  const q = searchEl.value.toLocaleLowerCase('tr-TR');
  const cat = categoryEl.value;
  const minScore = Number(scoreFilterEl.value || 0);
  const filtered = deals.filter(deal => {
    const haystack = `${deal.title} ${deal.sourceName} ${deal.category} ${deal.rating}`.toLocaleLowerCase('tr-TR');
    return (!q || haystack.includes(q)) && (!cat || (deal.category || 'Other') === cat) && (deal.score || 0) >= minScore;
  });

  setText('#totalDeals', deals.length);
  setText('#hotDeals', deals.filter(d => (d.score || 0) >= 60).length);
  setText('#radarHot', deals.filter(d => (d.score || 0) >= 60).length);
  setText('#sourceCount', new Set(deals.map(d => d.sourceName)).size);
  setText('#categoryCount', new Set(deals.map(d => d.category || 'Other')).size);
  setText('#generatedAt', new Date().toLocaleString('tr-TR'));
  setText('#healthText', deals.length ? 'aktif' : 'veri yok');

  renderBars('sourceBars', countBy(deals, d => d.sourceName || 'Unknown'));
  renderChips('categoryChips', countBy(deals, d => d.category || 'Other'));

  emptyEl.classList.toggle('hidden', filtered.length > 0);
  dealsEl.innerHTML = filtered.slice(0, 48).map(dealCard).join('');
}

function dealCard(deal) {
  const price = deal.price ? `${new Intl.NumberFormat('tr-TR').format(deal.price)} TL` : 'Fiyat algılanmadı';
  const badgeClass = deal.score >= 80 ? 'hot' : deal.score >= 60 ? 'good' : '';
  return `
    <article class="deal-card">
      <div class="deal-top">
        <div>
          <div class="badges"><span class="badge ${badgeClass}">${escapeHtml(deal.rating || 'Sinyal')}</span></div>
          <h3>${escapeHtml(deal.title || 'Başlıksız fırsat')}</h3>
        </div>
        <div class="score">${Math.round(deal.score || 0)}</div>
      </div>
      <div class="badges">
        <span class="badge">${escapeHtml(deal.category || 'Other')}</span>
        <span class="badge">${escapeHtml(deal.sourceName || 'Unknown')}</span>
        <span class="badge">${price}</span>
      </div>
      <a class="deal-link" href="${deal.url || '#'}" target="_blank" rel="noreferrer">Kaynağa git →</a>
    </article>`;
}

function countBy(items, picker) {
  return items.reduce((acc, item) => {
    const key = picker(item);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function renderBars(id, counts) {
  const root = document.querySelector('#' + id);
  const entries = Object.entries(counts).sort((a,b) => b[1] - a[1]).slice(0, 8);
  const max = Math.max(...entries.map(([,v]) => v), 1);
  root.innerHTML = entries.map(([name, value]) => `
    <div class="bar"><span>${escapeHtml(name)}</span><div class="track"><div class="fill" style="width:${Math.max(8, value / max * 100)}%"></div></div><b>${value}</b></div>
  `).join('');
}

function renderChips(id, counts) {
  const root = document.querySelector('#' + id);
  root.innerHTML = Object.entries(counts).sort((a,b) => b[1] - a[1]).map(([name, value]) => `<span class="chip">${escapeHtml(name)} · ${value}</span>`).join('');
}

function setText(selector, value) { document.querySelector(selector).textContent = value; }
function escapeHtml(value = '') { return String(value).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c])); }
