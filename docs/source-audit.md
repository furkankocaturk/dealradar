# Kaynak denetimi

Fırsat Radarı kaynak listesi önceki yerel fırsat botu prototipinden alındı. Gizli anahtarlar, bot tokenları ve kullanıcıya özel `.env` bilgileri taşınmadı.

## Aktif taşınan Telegram kaynakları

- https://t.me/indirimkaplani
- https://t.me/onemlifirsatlar
- https://t.me/ozelfirsat
- https://t.me/firsatavcilari01
- https://t.me/enesozen
- https://t.me/AmazonTRFirsat
- https://t.me/sicakfirsat
- https://t.me/firsatpaylasim
- https://t.me/indirim_gundemi

## Aktif forum/RSS kaynakları

- https://www.technopat.net/sosyal/bolum/indirim-kosesi.257/index.rss
- https://forum.shiftdelete.net/forums/sicak-firsatlar.233/index.rss
- https://forum.donanimhaber.com/sicak-firsatlar--f193

## Düzeltilen bozuk kaynaklar

- Eski: `https://forum.donanimhaber.com/rss/forum/193` → Yeni: `https://forum.donanimhaber.com/sicak-firsatlar--f193`
- Eski: `https://www.r10.net/external.php?type=RSS2&forumids=354` → Yeni: `https://www.r10.net/sicak-firsatlar/`

## Pasif bırakılan kaynaklar

- `https://forum.donanimarsivi.com/forumlar/sicak-firsatlar.22/index.rss` HTTP 404 döndürüyor.
- `https://forum.donanimhaber.com/rss/forum/1118` HTTP 404 döndürüyor.
- `https://www.r10.net/sicak-firsatlar/` erişim engeli nedeniyle devre dışı bırakıldı.

Bu kaynaklar silinmedi; `data/sources.json` içinde `disabled` olarak tutuldu. Böylece ileride yeni ve erişilebilir bir URL bulunursa tekrar aktif edilebilir.
