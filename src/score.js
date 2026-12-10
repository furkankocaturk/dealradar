export function scoreDeal(deal, watchlist = []) {
  let score = 0;
  const reasons = [];
  const lower = deal.title.toLocaleLowerCase('tr-TR');
  const watch = watchlist.find(item => lower.includes(item.keyword.toLocaleLowerCase('tr-TR')));

  if (watch) {
    score += 25;
    reasons.push(`takip kelimesi: ${watch.keyword}`);
  }

  if (deal.price && watch?.targetPrice && deal.price <= watch.targetPrice) {
    score += 35;
    reasons.push(`hedefe ulaştı: ${deal.price} <= ${watch.targetPrice}`);
  } else if (deal.price && watch?.targetPrice) {
    const distance = (deal.price - watch.targetPrice) / watch.targetPrice;
    if (distance <= 0.15) { score += 18; reasons.push('hedefe yakın fiyat'); }
  }

  if (/kupon|kod|koduyla|cashback|iade/i.test(deal.title)) {
    score += 15;
    reasons.push('kupon sinyali');
  }

  if (deal.price) {
    score += 10;
    reasons.push('fiyat algılandı');
  }

  score += Math.round((deal.sourceTrust ?? 0.5) * 15);
  reasons.push(`kaynak güveni: ${Math.round((deal.sourceTrust ?? 0.5) * 100)}%`);

  const capped = Math.max(0, Math.min(100, score));
  return { ...deal, score: capped, rating: rating(capped), reasons };
}

function rating(score) {
  if (score >= 80) return 'Çok güçlü fırsat';
  if (score >= 60) return 'İyi fırsat';
  if (score >= 40) return 'İzlenebilir';
  return 'Zayıf sinyal';
}
