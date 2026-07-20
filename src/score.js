export function scoreDeal(deal, watchlist = []) {
  let score = 0;
  const reasons = [];
  const lower = deal.title.toLocaleLowerCase('tr-TR');
  const watch = watchlist.find(item => lower.includes(item.keyword.toLocaleLowerCase('tr-TR')));

  if (watch) {
    score += 25;
    reasons.push(`watchlist: ${watch.keyword}`);
  }

  if (deal.price && watch?.targetPrice && deal.price <= watch.targetPrice) {
    score += 35;
    reasons.push(`target hit: ${deal.price} <= ${watch.targetPrice}`);
  } else if (deal.price && watch?.targetPrice) {
    const distance = (deal.price - watch.targetPrice) / watch.targetPrice;
    if (distance <= 0.15) { score += 18; reasons.push('near target price'); }
  }

  if (/kupon|kod|koduyla|cashback|iade/i.test(deal.title)) {
    score += 15;
    reasons.push('coupon signal');
  }

  if (deal.price) {
    score += 10;
    reasons.push('price detected');
  }

  score += Math.round((deal.sourceTrust ?? 0.5) * 15);
  reasons.push(`source trust: ${Math.round((deal.sourceTrust ?? 0.5) * 100)}%`);

  const capped = Math.max(0, Math.min(100, score));
  return { ...deal, score: capped, rating: rating(capped), reasons };
}

function rating(score) {
  if (score >= 80) return 'Çok güçlü fırsat';
  if (score >= 60) return 'İyi fırsat';
  if (score >= 40) return 'İzlenebilir';
  return 'Zayıf sinyal';
}
