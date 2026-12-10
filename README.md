# DealRadar

> English: DealRadar is a zero-dependency Node.js dashboard and CLI that collects, normalizes, and scores public deal signals from RSS feeds, forums, and public Telegram channels.

Türkiye’de herkese açık RSS, forum ve Telegram kaynaklarında paylaşılan indirim sinyallerini aramak, sıralamak ve kaydetmek için yerel bir web panosu.

## Başlatma

Node.js 20 veya yenisi yeterlidir; dış paket kurulumu gerekmez.

```powershell
npm start
```

Ardından `http://127.0.0.1:4173` adresini açın. Sunucu yalnızca bu bilgisayarda dinler.

## Panodaki özellikler

- Türkçe ürün, açıklama ve kaynak araması
- Kategori ve en düşük skor filtreleri
- Önerilen skor, paylaşım tarihi veya fiyat sıralaması
- Fırsatları kaydedip aynı tarayıcıda daha sonra bulma
- Büyük listede sayfalı gösterim
- Fiyat, önceki fiyat, kupon ve sponsorlu olma sinyalleri
- Veri kümesinin üretim tarihi ve örnek veri durumu
- Küçük ekran ve klavye ile kullanım desteği

Klavye kısayolları: `/` arama alanına geçer, `Esc` aramayı temizler.

## Veri ve kaynaklar

`data/deals.json` yerel veri kümesidir. Kayıtların eski paylaşım tarihleri korunmuştur. Bu nedenle eski bir kampanya hâlâ listede görünebilir; fiyat ve stok mağaza sayfasında doğrulanmalıdır.

`data/deals.json` ana fırsat veri kümesidir; `data/sample-deals.json` yalnızca ana küme boşsa yedek örnektir. `data/sources.json` kaynak envanterinin, `data/watchlists.json` takip kurallarının tek geçerli kaynağıdır. Pano API'si, CLI ve doğrulayıcı aynı `src/pipeline.js` akışında normalleştirme, puanlama ve yinelenen kayıt kontrolü yapar. Eski `data/watchlist.json` dosyası uyumluluk için bırakılmıştır ve çalışma akışında okunmaz.

`fetch` yeni kayıtları ana veri kümesiyle birleştirir; kaynaklar yanıt vermezse mevcut kayıtları korur. Her fırsatın başlığı, kaynak bağlantısı ve varyant parametreleri tutulur. Sadece bilinen izleme parametreleri kanonik eşleşme adresinden çıkarılır. Toplama herkese açık RSS ve Telegram sayfaları içindir; özel hesap, oturum açma veya erişim engeli aşma kullanmaz.

## Veri yenileme

```powershell
npm run fetch
npm run health
```

`fetch` kaynaklardan yeniden veri toplar ve yerel JSON dosyalarını günceller; ağ erişimi ile kaynakların kullanılabilir olmasını gerektirir. `health` kaynak durumunu kontrol eder. Pano bu komutları kendiliğinden çalıştırmaz.

## Kontroller

```powershell
npm run check
npm test
```

## Proje düzeni

```text
dashboard/   web arayüzü ve yerel sunucu
src/        veri toplama, fiyat ve fırsat puanlama kodu
data/       fırsat, örnek, kaynak ve takip verileri
docs/       ürün, kaynak, güvenlik ve yol haritası notları
tests/      Node.js yerleşik testleri
```
