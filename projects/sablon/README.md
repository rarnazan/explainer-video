# Şablon kullanımı

1. `index.html` içindeki `CONFIG` bloğunu düzenleyin: başlıklar, anlatım cümleleri, şerit adları, renkler, marka adı.
2. Kontrol: `node core/render/readcheck.mjs projects/sablon/index.html --aspect both`
3. Üretim: `node core/build-film.mjs projects/sablon/index.html --aspect 9:16 --out out/video.mp4`

Not: Sahne çizimleri (beyin, yatak, hafıza ağı, gün doğumu) uyku konusuna göre çizilmiştir.
Konu değişirse bu çizimler de konuya göre değiştirilmelidir.
