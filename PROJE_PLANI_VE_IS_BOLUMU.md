# 7 Günlük Yol Haritası ve İki Kişilik İş Bölümü

Bu belge, hem çalışan uygulamanın hem de 6 bölümlü akademik raporun **7 gün içinde paralel** ve çakışmasız tamamlanması için hazırlanmıştır.

---

## Roller ve Sorumluluk Alanları

| Alan | Kişi A — Arayüz, 3B Dijital İkiz & MR | Kişi B — IoT Backend, Blokzincir & Benchmark |
| :--- | :--- | :--- |
| **Kod Sorumluluğu** | `frontend/` (React, Vite, Three.js / `@react-three/fiber`, MediaPipe Hands kamera MR, Web Speech API sesli komut, canlı grafikler) | `backend/` & `blockchain/` (Node.js Express, WebSocket, `node:sqlite`, IoT simülatörü, otomasyon/anomali kuralları, Hardhat + Solidity `SmartBuildingTwin.sol`, `ethers.js`) |
| **Ortak Dosyalar** | `shared/houseConfig.json` ve `docs/DATA_CONTRACT.md` (Gün 1'de birlikte sabitlenir) | `shared/houseConfig.json` ve `docs/DATA_CONTRACT.md` (Gün 1'de birlikte sabitlenir) |
| **Rapor Sorumluluğu** | **2. Giriş** (3B/MR/XR literatürü ve karşılaştırma tablosunun arayüz kısmı), **3. Önerilen Yöntem** (3B Tablet Kiosk, Kamera MR & Sesli Komut), **4. Uygulama Sonuçları** (Arayüz ekran görüntüleri + PIECES kullanıcı anketi) | **2. Giriş** (IoT/Blokzincir/DT literatürü ve karşılaştırma tablosunun altyapı kısmı), **3. Önerilen Yöntem** (Hafif Backend, Hibrit On-Chain/Off-Chain, RBAC), **4. Uygulama Sonuçları** (Gas, Gecikme, CPU/RAM, Tamper testi tabloları), **6. Kaynaklar** format kontrolü |
| **Ortak Rapor Bölümleri** | **1. Özet**, **5. Sonuçlar** ve son bütünlük/atıf kontrolü | **1. Özet**, **5. Sonuçlar** ve son bütünlük/atıf kontrolü |

---

## Git Çalışma Akışı (Çakışmayı Önleme)

1. `main` dalı her zaman çalışır durumda tutulur.
2. **Kişi A:** `git checkout -b feature/frontend-3d-mr` dalında yalnızca `frontend/` ve kendi rapor eklemeleri üzerinde çalışır.
3. **Kişi B:** `git checkout -b feature/backend-blockchain` dalında yalnızca `backend/`, `blockchain/` ve kendi rapor eklemeleri üzerinde çalışır.
4. `shared/houseConfig.json` veya `docs/DATA_CONTRACT.md` değişikliği gerektiğinde iki kişi anlaşıp `main` üzerinden günceller.
5. Her akşam kısa bir senkronizasyonla dallar `main`'e birleştirilir (merge).

---

## Günlük Adım Adım Plan (Kod + Rapor Birlikte)

### Gün 1 — Temel Kurulum, Veri Sözleşmesi ve Literatür Toplama
- **Kod (Ortak):** `shared/houseConfig.json` ve `docs/DATA_CONTRACT.md` dosyalarının kesinleştirilmesi.
- **Kod (Kişi A):** Vite + React + Three.js kurulumunun yapılması; `houseConfig.json` verisini okuyarak 4 odalı (Salon, Mutfak, Yatak Odası, Giriş) 3B ev maketinin ekranda çizilmesi.
- **Kod (Kişi B):** `backend/` (Express + `ws` + `node:sqlite`) iskeletinin kurulması, IoT sensör simülatörünün (sıcaklık, nem, enerji W, hareket, duman) çalıştırılması.
- **Rapor (Ortak):** Her iki kişi baz makalenin kaynakçasındaki gerçek çalışmalardan ve 2023–2025 arası güncel gerçek makalelerden **4–5'er adet gerçek makale** bulup okur, PDF/DOI bilgilerini kaydeder.

### Gün 2 — 3B Etkileşim, Kural Motoru ve Akıllı Kontrat
- **Kod (Kişi A):** 3B odalara/cihazlara tıklanabilmesi, ışık/klima/priz/kapı kilidi görsel durumlarının (ışık yanması, klima göstergesi, duman alarmı kırmızı uyarısı) eklenmesi ve duvar tableti kenar kontrol panelinin tasarlanması.
- **Kod (Kişi B):** Enerji tasarrufu ve duman/sıcaklık anomali kurallarının backend'e eklenmesi. `blockchain/` altında Hardhat ile `SmartBuildingTwin.sol` kontratının (`storeRawString`, `storeBatchHash`, `logCriticalCommand`, `verifyBatchHash`, RBAC) yazılıp yerel ağa deploy edilmesi.
- **Rapor (Kişi A & B):** `report/RAPOR_TASLAGI.md` içinde **2. Giriş** bölümünün literatür özetleri ve karşılaştırma tablosunun ilk taslağının doldurulması.

### Gün 3 — Uçtan Uca Entegrasyon ve Veri Manipülasyon (Tamper) Testi
- **Kod (Kişi A):** Frontend'in backend `GET /api/state`, `POST /api/devices/:deviceId/control` ve WebSocket (`SENSOR_UPDATE`, `DEVICE_CHANGED`, `ALERT_TRIGGERED`) akışına bağlanması; üst barda rol seçici (`ADMIN` / `RESIDENT` / `GUEST`) ve Blockchain durum rozetinin gösterilmesi.
- **Kod (Kişi B):** Backend ↔ Hardhat köprüsünün (`ethers.js`) tamamlanması; periyodik/manuel batch hash kaydı (`POST /api/blockchain/commit-batch`), doğrulama (`POST /api/blockchain/verify`) ve demo amaçlı sahte veri değiştirme (`POST /api/demo/tamper`) endpoint'lerinin açılması.
- **Ortak Test:** 3B tabletten cihaza tıklandığında backend'de durumun değişmesi, kritik komutların/batch hash'lerin zincire yazılması ve tamper sonrası sistemin *"Veri Manipülasyonu Tespit Edildi"* uyarısı vermesi.
- **Rapor:** **3. Önerilen Yöntem** bölümünde mimari diyagramın çizilip alt başlıkların yazılması.

### Gün 4 — Temassız Kamera MR (El Hareketi), Sesli Komut ve Benchmarklar
- **Kod (Kişi A):** Standart web kamerası üzerine sanal durum kartlarının bindiği **Temassız MR Modu** + **MediaPipe Hands** el hareketi tanıma (`OPEN_PALM`, `CLOSED_FIST`, `ONE_FINGER`, `TWO_FINGERS`, `THREE_FINGERS`) + bonus **Web Speech API** Türkçe sesli komut entegrasyonu.
- **Kod (Kişi B):** Otomatik benchmark scriptlerinin yazılması:
  1. **Gas Maliyeti Kıyaslaması:** 10/50/100 sensör verisinde baz makale yöntemi (`storeRawString`) vs. hibrit yöntem (`storeBatchHash`).
  2. **Gecikme (Latency) Ölçümü:** Komut gönderimi → 3B güncelleme ve zincir loglama süresi (ms).
  3. **CPU/RAM Kullanımı:** Çalışma anında Node.js/Frontend kaynak tüketiminin baz makaledeki VMware ESXi (%61,83 RAM) ile kıyası.
- **Rapor:** **3. Önerilen Yöntem** bölümünün tamamlanması.

### Gün 5 — Kullanıcı Deneyi (PIECES), Ekran Görüntüleri ve Deneysel Tablolar
- **Kod & Deney (Kişi A):** 10–15 kişiye sistemin kullandırılması ve baz makaledeki **PIECES çerçevesi** (Performance, Information, Economic, Control, Efficiency, Services — 1'den 5'e puanlama) üzerinden kısa Google Forms anketi ile gerçek kullanıcı skorlarının hesaplanması; tüm ekran görüntülerinin (3B Kiosk, Kamera MR, Alarm, Blockchain doğrulama/tamper) alınması.
- **Deney (Kişi B):** Gas, gecikme, CPU/RAM ve tamper doğrulama çıktılarının tablolaştırılması ve grafikleştirilmesi.
- **Rapor:** **4. Uygulama Sonuçları** bölümünün gerçek ekran görüntüleri ve ölçüm tablolarıyla yazılması.

### Gün 6 — Raporun Tamamlanması ve Atıf Denetimi
- **Rapor (Ortak):** **1. Özet** ve **5. Sonuçlar** bölümlerinin yazılması.
- **Denetim (Ortak):**
  - Rapordaki **her atfın gerçek** bir makaleye ait olduğu ve metin içinde `[1]`, `[2]` şeklinde gerçekten kullanıldığı doğrulanır.
  - **6. Kaynaklar** bölümü IEEE formatında eksiksiz (yazar, başlık, dergi/konferans, yıl, DOI) düzenlenir.
  - Başka hiçbir yerden kopyala-yapıştır olmayan, tamamen özgün akademik dil kontrolü yapılır.

### Gün 7 — Demo Videosu, Kod Temizliği ve Çift Kanal Teslim
- **Kişi A:** 2 dakikalık akıcı bir ekran kaydı demo videosunun çekilmesi (3B tablet kontrolü → kamera MR el hareketi → sesli komut → duman alarmı → blockchain tamper tespiti) ve `README.md` ekran görüntülerinin eklenmesi.
- **Kişi B:** Temiz kurulum testinin (`npm install` sonrası sıfırdan çalıştırma) yapılması ve raporun PDF olarak dışa aktarılması.
- **Ortak Teslim Kontrol Listesi:**
  - [ ] Çalışan uygulama kodu + `README.md` hazırlandı.
  - [ ] 6 bölümlü özgün rapor PDF olarak hazırlandı.
  - [ ] Ödev başka hiçbir derste/yerde kullanılmadı.
  - [ ] **DEBSİS** ödev yükleme alanına yüklendi.
  - [ ] Hocanın **e-posta** adresine gönderildi.
