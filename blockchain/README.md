# Blockchain Modülü (`SmartBuildingTwin.sol`)

Bu modül, yerel **Hardhat** Ethereum test ağı üzerinde çalışan hibrit veri bütünlüğü ve rol tabanlı erişim kontrolü (**RBAC**) akıllı kontratını barındırır.

## Özellikler
- **RBAC (`setRole`, `hasAccess`, `setDeviceMinRole`):** `GUEST (1)`, `RESIDENT (2)`, `ADMIN (3)` yetki seviyeleri. Dış kapı kilidi (`entrance_lock`) kontrat seviyesinde yalnızca `ADMIN` yetkisine açıktır.
- **Hibrit Veri Bütünlüğü (`storeBatchHash`, `verifyBatchHash`):** Off-chain SQLite sensör paketlerinin 32-baytlık SHA-256 özetini tek bir depolama slotunda mühürler ve veri manipülasyonunu (tamper) tespit eder.
- **Kritik Komut Denetim İzi (`logCriticalCommand`):** Kapı kilidi ve güvenlik olaylarını zincir üzerinde değişmez olarak saklar.
- **Baz Makale Kıyas Fonksiyonu (`storeRawString`):** Hidayat vd. (2024) yaklaşımıyla doğrudan gas maliyeti kıyası yapmak için kullanılır.

## Komutlar

```powershell
cd blockchain
npm install
npm test
npm run benchmark
```

Yerel blokzincir düğümünü başlatmak ve kontratı deploy etmek için:

```powershell
# Terminal 1
npm run node

# Terminal 2
npm run deploy:local
```
