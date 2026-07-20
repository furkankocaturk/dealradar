const dealsEl = document.querySelector('#deals');
const searchEl = document.querySelector('#search');
const categoryEl = document.querySelector('#category');

let deals = [];

try {
  const response = await fetch('../data/deals.json');
  deals = await response.json();
} catch {
  const response = await fetch('../data/sample-deals.json');
  deals = await response.json();
}

for (const category of [...new Set(deals.map(d => d.category).filter(Boolean))].sort()) {
  const option = document.createElement('option');
  option.value = category;
  option.textContent = category;
  categoryEl.append(option);
}

function render() {
  const q = searchEl.value.toLocaleLowerCase('tr-TR');
  const cat = categoryEl.value;
  const filtered = deals.filter(deal => {
    const haystack = `${deal.title} ${deal.sourceName} ${deal.category}`.toLocaleLowerCase('tr-TR');
    return (!q || haystack.includes(q)) && (!cat || deal.category === cat);
  });

  document.querySelector('#totalDeals').textContent = deals.length;
  document.querySelector('#hotDeals').textContent = deals.filter(d => (d.score || 0) >= 60).length;
  document.querySelector('#sourceCount').textContent = new Set(deals.map(d => d.sourceName)).size;
  document.querySelector('#categoryCount').textContent = new Set(deals.map(d => d.category)).size;

  dealsEl.innerHTML = filtered.map(deal => `
    <article class="deal">
      <div class="meta">
        <span class="badge score">${deal.score ?? '-'} / 100</span>
        <span class="badge">${deal.rating ?? 'Sinyal'}</span>
        <span class="badge">${deal.category ?? 'Other'}</span>
      </div>
      <h3>${escapeHtml(deal.title)}</h3>
      <div class="meta">
        <span class="badge">${escapeHtml(deal.sourceName ?? 'Unknown')}</span>
        <span class="badge">${deal.price ? new Intl.NumberFormat('tr-TR').format(deal.price) + ' TL' : 'Fiyat algılanmadı'}</span>
      </div>
      <a href="${deal.url}" target="_blank" rel="noreferrer">Kaynağa git →</a>
    </article>`).join('');
}

function escapeHtml(value = '') {
  return value.replace(/[&<>"]/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[char]));
}

searchEl.addEventListener('input', render);
categoryEl.addEventListener('change', render);
render();
