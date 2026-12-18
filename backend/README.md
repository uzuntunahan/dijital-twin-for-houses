# Backend & IoT Modülü (`Express + WebSocket + node:sqlite + ethers.js`)

Bu modül, ağır VMware ESXi sanallaştırması yerine düşük bellek tüketen hafif bir **Node.js** süreci üzerinde çalışan IoT sensör simülatörü, otomasyon kural motoru, yerel `SQLite` (`node:sqlite`) veritabanı ve `SmartBuildingTwin.sol` blokzincir köprüsünü barındırır.

## Özellikler
- **Gerçek Zamanlı IoT Simülatörü:** `shared/houseConfig.json` içerisindeki 4 oda ve 8 cihaz için her 2 saniyede bir fiziksel duruma duyarlı sıcaklık, nem, güç tüketimi (`W`), hareket ve duman (`ppm`) verisi üretir.
- **Otomasyon ve Güvenlik Kural Motoru:**
  - Duman `> 300 ppm` olduğunda `CRITICAL` alarm üretir, yangın güvenliği için odadaki akıllı prizi otomatik kapatır ve aksiyonu blokzincire kaydeder.
  - Yüksek sıcaklık (`>= 32 °C`) uyarısı ve uzun süre hareketsiz kalan odalarda enerji tasarrufu için otomatik aydınlatma kapatma kuralı çalıştırır.
- **Çift Katmanlı RBAC & Akıllı Kontrat Köprüsü:** Cihaz yetkilerini (`GUEST`, `RESIDENT`, `ADMIN`) hem REST katmanında hem de `SmartBuildingTwin.sol` akıllı kontratı üzerinde doğrular. Ayrı bir `hardhat node` terminali açık değilse otomatik olarak gömülü EVM üzerinde kontratı ayağa kaldırır.
- **Hibrit SHA-256 Mühürleme & Tamper Tespiti:** Sensör verilerini `SQLite` içinde saklar, 20 kayıtta bir kanonik SHA-256 özetini blokzincire mühürler ve `/api/blockchain/verify` çağrısında off-chain veri manipülasyonunu tespit eder.

## Kurulum ve Çalıştırma

```powershell
cd backend
npm install
npm test
npm start
```

Sunucu varsayılan olarak `http://localhost:3001` (REST) ve `ws://localhost:3001` (WebSocket) adreslerinde çalışır.
