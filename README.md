# Akıllı Evler İçin Hibrit Blokzincir ve Temassız MR Tabanlı 3B Dijital İkiz Sistemi

Bu proje, **Dijital Dönüşüm** dersi kapsamında, temel alınan *"Digital Twin System for Smart Buildings Integrated with Blockchain and Mixed Reality Technology"* (Hidayat vd., 2024) makalesindeki yöntemin kısıtlarını gidermek ve daha erişilebilir, güvenli, düşük maliyetli bir akıllı ev dijital ikizi sunmak amacıyla geliştirilmektedir.

## Baz Makaleden Temel Farklarımız ve İyileştirmeler

1. **HoloLens 2 Yerine Duvar Tableti 3B Kiosk + Gözlüksüz Kamera Tabanlı MR & Sesli Komut:**
   - Evin girişine mıknatısla asılan bir tablet senaryosu üzerinden dokunmatik 3B Dijital İkiz kontrolü (`React + Vite + Three.js`).
   - Eller ıslak veya kirliyken ekrana dokunmadan kontrol için standart web kamerası + **MediaPipe Hands** tabanlı temassız el hareketi / MR katmanı.
   - Eller doluyken kullanım için tarayıcı içi Türkçe sesli komut (`Web Speech API`).
2. **Zincire Ham String Yazma Yerine Hibrit (Off-Chain + On-Chain) Blokzincir & RBAC:**
   - Yüksek frekanslı sensör verileri yerel `SQLite` veritabanında tutulur; Ethereum/Hardhat akıllı kontratına yalnızca **SHA-256 toplu veri özeti (batch hash)** ve kritik komut logları yazılır.
   - `ADMIN`, `RESIDENT` ve `GUEST` rollerini içeren akıllı kontrat tabanlı erişim kontrolü (**RBAC**) ve veri manipülasyonu (tamper) tespiti.
   - Baz makalenin `storeRawString` yaklaşımı da kıyaslama (gas tasarrufu benchmark) amacıyla akıllı kontratta ölçümlenir.
3. **Ağır VMware ESXi Yerine Hafif Node.js + Kural Motoru Mimarisi:**
   - Yüksek RAM/CPU tüketen sanallaştırma yerine hafif `Node.js` (`Express + WebSocket + node:sqlite`) servisi ve enerji tasarrufu/anomali kuralları.

## Klasör Yapısı

- `shared/` — Frontend 3B sahnesi ve Backend IoT simülatörü için tek doğruluk kaynağı (`houseConfig.json`).
- `docs/` — İki geliştirici arasındaki REST/WebSocket ve akıllı kontrat veri sözleşmesi (`DATA_CONTRACT.md`).
- `frontend/` — Duvar tableti 3B Dijital İkiz arayüzü, kamera MR el hareketi ve sesli komut modülü.
- `backend/` — IoT sensör simülatörü, kural motoru, SQLite veritabanı ve blockchain köprüsü.
- `blockchain/` — Hardhat geliştirme ağı, `SmartBuildingTwin.sol` akıllı kontratı ve gas benchmark scriptleri.
- `report/` — Ders rapor şablonu (`RAPOR_TASLAGI.md`) ve deneysel çıktılar.

## Başlangıç Dokümanları

- [7 Günlük Yol Haritası ve İş Bölümü](PROJE_PLANI_VE_IS_BOLUMU.md)
- [API, WebSocket ve Akıllı Kontrat Sözleşmesi](docs/DATA_CONTRACT.md)
- [Akademik Rapor Taslağı](report/RAPOR_TASLAGI.md)
