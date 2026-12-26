# API, WebSocket ve Akıllı Kontrat Veri Sözleşmesi

Bu belge, **Kişi A (Frontend)** ile **Kişi B (Backend & Blockchain)** arasındaki kesin arayüz sözleşmesini tanımlar.

- **REST Base URL:** `http://localhost:3001`
- **WebSocket URL:** `ws://localhost:3001`
- **Roller (`role`):** `ADMIN` | `RESIDENT` | `GUEST`
- **Komut Kaynağı (`source`):** `TABLET_3D` | `CAMERA_MR_GESTURE` | `VOICE_CMD` | `AUTOMATION_RULE`

---

## 1. REST Endpoints

### `GET /api/state`
Sistemin güncel tam durumunu döner (odalar, cihazlar, son sensör okumaları, aktif alarmlar ve son blokzincir özeti).

**Response (`200 OK`):**
```json
{
  "timestamp": "2026-12-04T09:30:00.000Z",
  "rooms": [
    {
      "id": "living_room",
      "name": "Salon",
      "sensors": {
        "temperature": 23.4,
        "humidity": 46,
        "power_w": 24,
        "motion": true,
        "smoke": 22
      }
    }
  ],
  "devices": [
    {
      "id": "living_light",
      "roomId": "living_room",
      "name": "Salon Aydınlatma",
      "type": "light",
      "state": true,
      "value": 80,
      "powerWatts": 24,
      "minRole": "GUEST"
    }
  ],
  "alerts": [],
  "blockchain": {
    "network": "hardhat-local",
    "contractAddress": "0x...",
    "lastBatchId": 4,
    "lastBatchTxHash": "0x...",
    "integrityStatus": "VERIFIED"
  }
}
```

---

### `POST /api/devices/:deviceId/control`
Bir cihazı açar/kapatır veya değerini (örn. klima sıcaklığı, ışık parlaklığı) günceller. Backend RBAC yetkisini doğrular, SQLite'a yazar ve kritik komutsa akıllı kontrata kaydeder.

**Request Body:**
```json
{
  "state": false,
  "value": 0,
  "role": "RESIDENT",
  "actor": "tablet-kiosk-01",
  "source": "CAMERA_MR_GESTURE"
}
```

**Response (`200 OK`):**
```json
{
  "ok": true,
  "device": {
    "id": "living_light",
    "state": false,
    "value": 0
  },
  "latencyMs": 12,
  "blockchainTxHash": null
}
```

**Response (`403 Forbidden` - Yetki Yetersizliği / RBAC):**
```json
{
  "ok": false,
  "error": "RBAC_DENIED",
  "message": "Bu cihaz (entrance_lock) için en az ADMIN yetkisi gereklidir."
}
```

---

### `GET /api/blockchain/logs`
Son on-chain batch özetlerini, kritik komut loglarını ve son doğrulama durumunu döner.

**Response (`200 OK`):**
```json
{
  "integrityStatus": "VERIFIED",
  "batches": [
    {
      "batchId": 4,
      "recordCount": 20,
      "sha256Hash": "0x...",
      "txHash": "0x...",
      "gasUsed": "48210",
      "createdAt": "2026-12-04T09:28:00.000Z"
    }
  ],
  "criticalCommands": [
    {
      "deviceId": "entrance_lock",
      "action": "LOCKED",
      "role": "ADMIN",
      "source": "TABLET_3D",
      "txHash": "0x...",
      "timestamp": "2026-12-04T09:25:10.000Z"
    }
  ]
}
```

---

### `POST /api/blockchain/commit-batch`
Henüz zincire mühürlenmemiş off-chain sensör kayıtlarını gruplar, SHA-256 özetini hesaplar ve `storeBatchHash` ile akıllı kontrata kaydeder.

**Response (`200 OK`):**
```json
{
  "ok": true,
  "batchId": 5,
  "recordCount": 25,
  "sha256Hash": "0x...",
  "txHash": "0x...",
  "gasUsed": "48190"
}
```

---

### `POST /api/blockchain/verify`
Off-chain SQLite'taki son mühürlenmiş batch kayıtlarının güncel SHA-256 özetini yeniden hesaplar ve akıllı kontrattaki kayıtlı hash ile karşılaştırır.

**Response (`200 OK`):**
```json
{
  "ok": true,
  "integrityStatus": "VERIFIED",
  "checkedBatchId": 5,
  "expectedHash": "0x...",
  "actualHash": "0x...",
  "tampered": false
}
```

---

### `POST /api/demo/tamper`
Deneysel bütünlük testi ve sunum demosu için SQLite'taki geçmiş bir sensör kaydını kasıtlı olarak değiştirir. Sonrasında `POST /api/blockchain/verify` çağrıldığında `integrityStatus: "TAMPERED"` dönmelidir.

### `POST /api/demo/smoke`
Mutfakta duman anomalisini (`420 ppm > 300 ppm`) simüle ederek `CRITICAL` alarm ve otomatik akıllı priz (`kitchen_plug`) güvenlik kesmesini tetikler.

### `POST /api/demo/humidity`
Banyoda yüksek nem anomalisini (`%82 >= %75`) simüle ederek `WARNING` alarm ve otomatik nem tahliye fanı (`bathroom_fan`) başlatma kuralını tetikler.

### `POST /api/demo/restore`
Manipüle edilen SQLite satırlarını orijinal değerlerine döndürür, duman/nem alarmlarını temizler ve blokzincir bütünlüğünü yeniden doğrular.

**Request Body:**
```json
{
  "batchId": 5
}
```

**Response (`200 OK`):**
```json
{
  "ok": true,
  "message": "Demo amaçlı off-chain sensör kaydı manipüle edildi.",
  "affectedBatchId": 5
}
```

---

### `GET /api/metrics`
Raporun **4. Uygulama Sonuçları** bölümü için anlık CPU, RAM, ortalama komut gecikmesi ve gas tasarruf istatistiklerini döner.

**Response (`200 OK`):**
```json
{
  "process": {
    "rssMb": 68.4,
    "heapUsedMb": 29.1,
    "uptimeSec": 420
  },
  "latency": {
    "avgControlMs": 9.4,
    "avgChainCommitMs": 41.2
  },
  "gasComparison": {
    "baselineRawStringPerRecord": 57590,
    "hybridBatchPer20Records": 48210,
    "savingsPercent": 95.8
  }
}
```

---

## 2. WebSocket Mesajları (`ws://localhost:3001`)

Tüm mesajlar `{ "type": "...", "payload": { ... }, "timestamp": "..." }` zarfı içinde gönderilir:

1. `STATE_SNAPSHOT`: İstemci bağlandığında ilk tam durum gönderilir.
2. `SENSOR_UPDATE`: Her 2 saniyede bir tüm odaların güncel sensör değerleri yayınlanır.
3. `DEVICE_CHANGED`: Herhangi bir kaynaktan (`TABLET_3D`, `CAMERA_MR_GESTURE`, `VOICE_CMD`, `AUTOMATION_RULE`) cihaz durumu değiştiğinde yayınlanır.
4. `ALERT_TRIGGERED`: Duman > 300 ppm veya yüksek sıcaklık/güç anomalisi oluştuğunda yayınlanır (`{ alertId, roomId, severity, message }`).
5. `BLOCKCHAIN_COMMITTED`: Yeni bir batch hash veya kritik komut zincire yazıldığında yayınlanır.

---

## 3. Akıllı Kontrat Özeti (`SmartBuildingTwin.sol`)

| Fonksiyon | Amaç | Kullanım Yeri |
| :--- | :--- | :--- |
| `storeBatchHash(uint256 batchId, bytes32 dataHash, uint256 recordCount)` | Off-chain sensör paketinin SHA-256 özetini düşük gas maliyetiyle kaydeder. | Hibrit yöntem (üretim akışı) |
| `verifyBatchHash(uint256 batchId, bytes32 currentHash) view returns (bool)` | Off-chain verinin değiştirilip değiştirilmediğini doğrular. | Veri bütünlüğü / Tamper testi |
| `logCriticalCommand(string deviceId, string action, string role)` | Kapı kilidi ve alarm gibi kritik olayları zincire işler. | Güvenlik & denetim izi |
| `setRole(address user, uint8 role)` | `GUEST (1)`, `RESIDENT (2)`, `ADMIN (3)` yetkilerini yönetir. | RBAC erişim kontrolü |
| `storeRawString(string payload)` | Her sensör verisini ham string olarak zincire yazar. | **Yalnızca Hidayat vd. (2024) ile gas kıyası benchmarkı için** |
