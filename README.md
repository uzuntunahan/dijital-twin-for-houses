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

## Kurulum ve Çalıştırma

### Gereksinimler
- **Node.js 22+** (yerleşik `node:sqlite` modülü kullanılır; testler `Node.js 26.13.0` ile doğrulandı).
- `npm` paket yöneticisi.

### 1. Blokzincir Bağımlılıkları ve Kontrat Testleri (Zorunlu)
Backend, `127.0.0.1:8545` üzerinde harici bir Hardhat düğümü bulamazsa `blockchain/node_modules/hardhat` üzerinden gömülü yerel Hardhat EVM ağını otomatik olarak başlatır. Bu nedenle `backend` çalıştırılmadan önce `blockchain` klasöründe `npm install` yapılmalıdır:

```bash
cd blockchain
npm install
npm test      # İsteğe bağlı: 6 akıllı sözleşme testini çalıştırır
```

### 2. Backend Servisi (REST + WebSocket + SQLite + Gömülü Hardhat)
```bash
cd backend
npm install
npm test      # Uçtan uca REST, WebSocket, RBAC, otomasyon ve tamper testi
npm start     # http://localhost:3001
```

### 3. Frontend Arayüzü (3B Dijital İkiz Kiosk)
Yeni bir terminalde:

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173
```

Üretim derlemesi için:
```bash
npm run build
```

## Rol ve Yetki Kullanımı

- Aktif kullanıcı rolü (**Misafir**, **Sakin**, **Yönetici**) doğrudan arayüzün üst kısmındaki rol seçiciden belirlenir.
- Dokunmatik 3B kart/model kontrolleri, **Türkçe sesli komutlar** (`Web Speech API`) ve **kamera el hareketleri** (`MediaPipe Hands`) aynı kontrol servisine bağlanır ve **o anda ekranda seçili olan rolün yetkilerini** kullanır.
- Sesli komutlarda veya kamera modunda konuşmacı/kişi kimlik doğrulaması yapılmaz.
- Toplu sahnelerde (ör. **Evden çıkış** / `AWAY_MODE`) seçili rolün kapatmaya yetkisi olmadığı cihazlar ve kilitlenemeyen giriş kapısı ekrandaki bildirimde açıkça listelenir.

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
