# Backend & IoT Modülü (Kişi B)

Bu klasör, **Adım 2** itibarıyla hafif **Node.js (Express + ws + yerleşik node:sqlite)** tabanlı IoT ve otomasyon sunucusunu barındıracaktır.

## Planlanan Özellikler
- `shared/houseConfig.json` ile uyumlu gerçek zamanlı IoT sensör simülatörü (sıcaklık, nem, güç tüketimi W, hareket, duman ppm).
- Enerji tasarrufu ve güvenlik için kural motoru (ör. hareket yoksa ışığı kapat, duman > 300 ppm ise alarm üret).
- Off-chain sensör ve komut geçmişi için yerel `SQLite` (`node:sqlite`) veritabanı.
- `blockchain/` modülü ile `ethers.js` üzerinden konuşarak batch SHA-256 hash kaydı, kritik komut loglama ve tamper (veri manipülasyonu) doğrulama.
- `docs/DATA_CONTRACT.md` sözleşmesine uygun REST API ve WebSocket sunucusu.
