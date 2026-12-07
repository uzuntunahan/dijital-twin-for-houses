# Blockchain Modülü (Kişi B)

Bu klasör, **Adım 2** itibarıyla Hardhat tabanlı yerel Ethereum ağı ve `SmartBuildingTwin.sol` akıllı kontratını barındıracaktır.

## Planlanan Özellikler
- **RBAC (Rol Tabanlı Erişim Kontrolü):** `ADMIN`, `RESIDENT` ve `GUEST` yetki seviyeleri.
- **Hibrit Veri Bütünlüğü (`storeBatchHash`):** Off-chain SQLite verilerinin SHA-256 özetlerini zincire yazma ve `verifyBatchHash` ile doğrulama.
- **Kritik Komut Loglama (`logCriticalCommand`):** Kapı kilidi, alarm ve rol değişiklikleri gibi kritik eylemleri değişmez kayıt altına alma.
- **Kıyaslama Fonksiyonu (`storeRawString`):** Baz makaledeki (Hidayat vd., 2024) her IoT verisini string olarak zincire yazma yaklaşımıyla doğrudan gas maliyeti kıyası yapabilmek için benchmark scriptlerinde kullanılır.
