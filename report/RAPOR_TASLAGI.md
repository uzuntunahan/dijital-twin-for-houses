"# Blokzincir ve Temassız Karma Gerçeklik Destekli Akıllı Evler İçin Hibrit Dijital İkiz Sistemi

**Ders:** Dijital Dönüşüm  
**Hazırlayanlar:** [Öğrenci 1 Ad Soyad — Kişi A] & [Öğrenci 2 Ad Soyad — Kişi B]  
**Teslim Notu:** Bu rapor tamamen özgündür; başka hiçbir yerde kullanılmamıştır. Hem DEBSİS sistemine yüklenmeli hem de ders sorumlusuna e-posta ile gönderilmelidir.

---

## 1. Özet
*(Sorumlu: Ortak — 150–250 kelime, tüm bölümler bittikten sonra son rakamlarla güncellenecek)*

> **Yazım Kontrol Listesi:**
> - **Problem:** Akıllı binalarda IoT veri güvenliği, yüksek donanım maliyeti (HoloLens 2) ve her sensör verisinin blokzincire doğrudan yazılmasından kaynaklanan yüksek gas/kaynak maliyeti.
> - **Baz Çalışma:** Hidayat vd. (2024) çalışmasının güçlü ve kısıtlı yönleri [1].
> - **Önerilen Yöntem:** Duvar tableti 3B Dijital İkiz kiosk + standart kamera tabanlı temassız el hareketi (MR) + sesli komut bonusu; hafif Node.js/SQLite IoT otomasyonu; hibrit (off-chain + on-chain SHA-256 batch hash) blokzincir ve RBAC.
> - **Temel Bulgular:** 4. bölümde ölçülen gerçek gas tasarrufu (%...), komut gecikmesi (... ms), RAM/CPU kullanımı ve PIECES kullanıcı memnuniyeti (.../5) tek cümlede özetlenir.

[Buraya 150–250 kelimelik Türkçe özet yazılacak.]

**Anahtar Kelimeler:** Dijital İkiz, Akıllı Ev, Hibrit Blokzincir, Karma Gerçeklik, Temassız Etkileşim, IoT.

---

## 2. Giriş
*(Sorumlu: Kişi A [3B/MR/XR literatürü] + Kişi B [IoT/Blokzincir/DT literatürü])*

### 2.1 Çalışmanın Arka Planı ve Önemi
Akıllı bina ve akıllı ev teknolojileri; enerji verimliliği, güvenlik ve kullanıcı konforu için IoT sensör ağlarına dayanmaktadır [1], [2]. Ancak klasik merkezi IoT mimarileri veri manipülasyonuna açık kalırken, son yıllarda önerilen Dijital İkiz (Digital Twin) ve Blokzincir tabanlı yaklaşımlar hem görselleştirme hem de veri bütünlüğü açısından yeni çözümler sunmaktadır [1], [6].

### 2.2 Mevcut Uygulama ve Makalelerin Özetleri
*(Not: Aşağıdaki 12 gerçek kaynağın tümü hakemli dergi/konferans yayınlarıdır ve DOI bilgileri `report/LITERATUR_TARAMASI.md` dosyasında doğrulama bağlantılarıyla verilmiştir.)*

- **Hidayat vd. (2024) [1]:** Microsoft HoloLens 2, Unity/MRTK, Sweet Home 3D, VMware ESXi üzerinde IoT platformu ve Ethereum Sepolia akıllı kontratlarını birleştiren bir akıllı bina dijital ikizi geliştirmişlerdir. Sistem 20 kullanıcıyla yapılan PIECES anketinde 4,48/5 memnuniyet almış; ancak pahalı MR gözlüğüne bağımlılık, VMware sanallaştırma yükü (ortalama %61,83 RAM kullanımı), her sensör verisini ham string olarak zincire yazma (örnek işlemde 57.590 gas) ve veriyi şifreli varsayma gibi kısıtlar barındırmaktadır.
- **Verma vd. (2019) [2]:** Akıllı binalarda algılama, kontrol ve IoT altyapılarını kapsamlı biçimde incelemiş; cihaz heterojenliği, enerji verimliliği ve veri güvenliği zorluklarını ortaya koymuştur.
- **Stolojescu-Crisan vd. (2021) [3]:** IoT tabanlı akıllı ev otomasyon mimarisi geliştirerek sensör ve aktüatörlerin uzaktan yönetimini göstermiş, ancak blokzincir tabanlı değişmez denetim izi veya 3B dijital ikiz katmanı sunmamıştır.
- **Siountri vd. (2020) [4]:** BIM, IoT ve Blokzincir teknolojilerinin akıllı bina yönetiminde birlikte çalışabilirliğini incelemiş; güvenli veri paylaşımı için mimari gereksinimleri tanımlamıştır.
- **Rahman vd. (2020) [5]:** *DistBlockBuilding* çalışmasında akıllı bina yönetimi için SDN-IoT tabanlı dağıtık blokzincir ağı önermiş ve ağ güvenliğini artırmıştır; fakat kullanıcı dostu bir 3B/MR arayüzü içermemektedir.
- **Arissabarno vd. (2023) [6]:** Karma Gerçeklik tabanlı akıllı laboratuvar sistemlerinde blokzincir entegrasyonunu incelemiş; etkileşim verilerinin zincir üzerinde kaydedilmesini önermiştir.
- **Toreh vd. (2023) [7]:** Karma Gerçeklik ile bütünleşik IoT cihazlarının ses tanıma aracılığıyla kontrolünü gerçekleştirmiş, çok kipli (multimodal) kontrolün kullanılabilirliği artırdığını göstermiştir.
- **Hanfati vd. (2022) [8]:** Özel donanım bağımlılığını azaltan tarayıcı tabanlı WebXR mimarisinin erişilebilirliğini ortaya koymuştur.
- **Sadri vd. (2023) [9]:** Yapılı çevrede Dijital İkiz ve Blokzincir entegrasyonunu inceleyen 86 çalışmalık sistematik derlemede, iki teknolojinin birleşiminde ölçeklenebilirlik, işlem maliyeti ve gerçek zamanlı veri senkronizasyonu konularının temel açık araştırma alanları olduğunu ortaya koymuştur.
- **Liu vd. (2023) [10]:** Akıllı evlerde yoğun IoT verisini zincir dışında (*off-chain*) tutup yalnızca hafif doğrulama ve denetim özetlerini (*on-chain*) kaydeden konsorsiyum blokzincir mimarisi önererek defter şişmesini ve gecikmeyi azaltmıştır.
- **Gono vd. (2024) [11]:** Akıllı ev IoT cihazları (aydınlatma, kilit ve güvenlik sistemleri) için blokzincir tabanlı erişim kontrolü yaklaşımlarını incelemiş; kullanıcı imzalı ve sunucu imzalı işlem modellerinin yetki güvenliği ve gecikme üzerindeki etkilerini karşılaştırmıştır.
- **Alabdullah vd. (2023) [12]:** Akıllı ev otomasyonunda standart kamera görüntülerinden işaretçisiz el hareketi tanıma yöntemi geliştirerek özel eldiven veya pahalı gözlük gerektirmeden temassız cihaz kontrolünün yüksek doğrulukla yapılabildiğini göstermiştir.

### 2.3 Mevcut Çalışmaların Karşılaştırılması

| Çalışma | Odak / Alan | Görselleştirme / Etkileşim | Blokzincir Yaklaşımı | Erişim Kontrolü & Güvenlik | Tespit Edilen Kısıtlar |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Hidayat vd. (2024) [1] | Akıllı Bina Dijital İkizi | HoloLens 2 (Unity/MRTK) + Sweet Home 3D | Ethereum Sepolia'ya ham string yazımı | Temel kayıt, RBAC yok, hex veri şifreli değil | Pahalı donanım, ağır VMware yükü, yüksek gas maliyeti |
| Stolojescu-Crisan vd. (2021) [3] | Akıllı Ev Otomasyonu | Web/Mobil panel (2B) | Yok | Standart sunucu güvenliği | 3B dijital ikiz ve değişmez denetim izi yok |
| Siountri vd. (2020) [4] | Akıllı Bina / Müze BMS | BIM tabanlı kavramsal model | Blokzincir + BIM entegrasyonu | Mimari düzeyde güvenlik | Gerçek zamanlı MR/temassız kullanıcı arayüzü yok |
| Rahman vd. (2020) [5] | SDN-IoT Akıllı Bina Ağı | Yok (Ağ katmanı) | Dağıtık SDN-Blokzincir | Ağ trafiği doğrulaması | Son kullanıcı kontrol arayüzü ve dijital ikiz yok |
| Arissabarno vd. (2023) [6] | MR Akıllı Laboratuvar | HoloLens / MR arayüzü | Blokzincir kayıt katmanı | Değişmez işlem kaydı | Yüksek donanım maliyeti ve enerji otomasyonu eksikliği |
| Sadri vd. (2023) [9] | Dijital İkiz + Blokzincir Derlemesi | Yok (Sistematik derleme) | Yaşam döngüsü & DT entegrasyonu | Literatür düzeyinde analiz | Uygulamalı prototip ve temassız arayüz sunmaz |
| Liu vd. (2023) [10] | Akıllı Ev Denetimi | Yok | Hibrit (Off-Chain veri + On-Chain özet) | Hafif mesaj doğrulama | 3B dijital ikiz ve el/sesli kontrol katmanı yok |
| Gono vd. (2024) [11] | Akıllı Ev Erişim Kontrolü | Standart yönetim istemcisi | Akıllı kontrat / imza tabanlı | Rol ve işlem yetkilendirme | 3B görselleştirme ve MR etkileşimi yok |
| Alabdullah vd. (2023) [12] | Temassız Ev Kontrolü | Kamera tabanlı el hareketi | Yok | Yerel sınıflandırma | 3B dijital ikiz ve blokzincir bütünlüğü yok |
| **Önerilen Sistem (2026)** | **Akıllı Ev Dijital İkizi** | **3B Duvar Tableti Kiosk + Kamera MR (El) + Ses** | **Hibrit (Off-Chain SQLite + On-Chain SHA-256 Batch)** | **Akıllı Kontrat RBAC (`ADMIN`/`RESIDENT`/`GUEST`) + Tamper Tespiti** | **Donanım sensör yerine simülasyon (kısıt olarak 5. bölümde belirtilir)** |

### 2.4 Çalışmanın Amacı
Bu çalışma, [1] numaralı temel makaledeki donanım bağımlılığı, yüksek blokzincir işlem maliyeti ve ağır sanallaştırma yükü problemlerini çözerek; **giriş duvar tableti 3B arayüzü, ıslak/kirli el senaryoları için kameraya dayalı temassız MR el hareketi, eller doluyken Türkçe sesli komut ve hibrit SHA-256 blokzincir mimarisi** sunmayı amaçlamaktadır.

---

## 3. Önerilen Yöntem
*(Sorumlu: Kişi A [3.2], Kişi B [3.3, 3.4], Ortak [3.1])*

### 3.1 Baz Makaledeki Sorunların Analizi ve Genel Mimari
*(Buraya 3 katmanlı yeni sistem mimari şemanızı — Kullanıcı/3B Tablet & Kamera MR Katmanı ↔ Hafif IoT & Kural Motoru Katmanı ↔ Hibrit Blokzincir Katmanı — ekleyin.)*

### 3.2 Kullanıcı Etkileşim Katmanı: 3B Duvar Tableti, Kamera MR ve Sesli Komut *(Kişi A)*
- **Ana Mod — Duvar Tableti 3B Dijital İkiz Kiosk:** `React + Three.js` ile `shared/houseConfig.json` şemasından üretilen 4 odalı (Salon, Mutfak, Yatak Odası, Giriş) etkileşimli 3B maket.
- **Temassız Mod — Kamera Tabanlı MR (`MediaPipe Hands`):** Mutfakta veya ıslak/kirli elle ekrana dokunmadan kontrol için el hareketi haritası (`OPEN_PALM`, `CLOSED_FIST`, `ONE_FINGER`, `TWO_FINGERS`, `THREE_FINGERS`).
- **Eller Doluyken Sesli Komut Bonusu (`Web Speech API`):** Türkçe anahtar kelimelerle hızlı sahne tetikleme.

### 3.3 Hafif IoT Katmanı ve Akıllı Otomasyon Kural Motoru *(Kişi B)*
- VMware ESXi yerine düşük kaynak tüketimli `Node.js (Express + ws + node:sqlite)` mimarisi.
- Oda bazlı sensör akışı (sıcaklık, nem, güç W, hareket, duman ppm) ve otomatik kurallar (hareket olmadığında ışığı kapatma, duman > 300 ppm olduğunda alarm üretme).

### 3.4 Hibrit Blokzincir Mimarisi ve RBAC Güvenliği *(Kişi B)*
- **Off-Chain + On-Chain Ayrımı:** Ham sensör kayıtları yerel `SQLite` içinde saklanır; belirli aralıklarla alınan SHA-256 özeti `SmartBuildingTwin.sol` kontratındaki `storeBatchHash` fonksiyonuyla mühürlenir.
- **Rol Tabanlı Erişim Kontrolü (RBAC):** `GUEST`, `RESIDENT` ve `ADMIN` rolleri (ör. dış kapı kilidi yalnızca `ADMIN`).
- **Veri Bütünlüğü Doğrulaması:** `verifyBatchHash` ile off-chain verideki en küçük değişikliğin bile tespit edilmesi.

---

## 4. Uygulama Sonuçları
*(Sorumlu: Kişi B [4.1–4.4], Kişi A [4.5–4.6])*

### 4.1 Deney Ortamı ve Sistem Ekran Görüntüleri
*(3B Duvar Tableti Kiosk, Kamera MR el hareketi, Duman alarmı ve Blockchain doğrulama/tamper ekran görüntülerini buraya ekleyin.)*

### 4.2 Gas Maliyeti Karşılaştırması (Baz Yöntem vs. Hibrit Yöntem)
| Kayıt Senaryosu | Baz Yöntem (`storeRawString`, Hidayat vd. [1] yaklaşımı) | Önerilen Hibrit Yöntem (`storeBatchHash`) | Tasarruf Oranı (%) |
| :--- | :--- | :--- | :--- |
| Tekil referans işlem (Hidayat vd. [1]) | 57.590 gas *(baz makale Fig. 7)* | — | — |
| 20 Sensör Kaydı | `[Ölçülen değer yazılacak]` | `[Ölçülen değer yazılacak]` | `%[...]` |
| 50 Sensör Kaydı | `[Ölçülen değer yazılacak]` | `[Ölçülen değer yazılacak]` | `%[...]` |
| 100 Sensör Kaydı | `[Ölçülen değer yazılacak]` | `[Ölçülen değer yazılacak]` | `%[...]` |

### 4.3 Sistem Kaynak Tüketimi ve Tepki Gecikmesi (Latency)
| Metrik | Hidayat vd. (2024) [1] | Önerilen Sistem | Yorum |
| :--- | :--- | :--- | :--- |
| Sunucu / Altyapı | VMware ESXi (5 CPU, 6 GB RAM) | Node.js + SQLite + Hardhat | Sanallaştırma yükü ortadan kaldırıldı |
| Ortalama CPU / RAM | 69,25 MHz / %61,83 RAM *(Tablo II)* | `[Ölçülen CPU % / RAM MB]` | `[...]` |
| Komut → 3B Tepki Gecikmesi | Raporlanmamış | `[Ölçülen ort. ms]` | Gerçek zamanlı WebSocket akışı |
| Zincir Mühürleme Süresi | Tekil Sepolia tx | `[Ölçülen ort. ms]` | `[...]` |

### 4.4 Veri Manipülasyonu (Tamper) ve RBAC Güvenlik Testi
- **Senaryo 1 (Yetkisiz Erişim):** `GUEST` veya `RESIDENT` rolüyle `entrance_lock` kontrol denemesi → `403 RBAC_DENIED` sonucu ve ekran görüntüsü.
- **Senaryo 2 (Tamper Tespiti):** `POST /api/demo/tamper` ile SQLite kaydı değiştirildikten sonra `POST /api/blockchain/verify` çağrısının `TAMPERED` uyarısı üretmesi.

### 4.5 PIECES Çerçevesi ile Kullanıcı Değerlendirmesi *(Kişi A)*
*(Baz makalede 20 katılımcı ve 15 soru ile ölçülen PIECES formülü $S_{avg} = nS / nG$ kullanılarak kendi test grubunuzun puanları girilecektir.)*

| PIECES Kriteri | Hidayat vd. (2024) [1] (HoloLens 2) | Önerilen Sistem (3B Tablet + Kamera MR) |
| :--- | :--- | :--- |
| Performance (Performans) | 4,40 | `[Ölçülen]` |
| Information (Bilgi) | 4,60 | `[Ölçülen]` |
| Economic (Ekonomik) | 4,40 | `[Ölçülen]` |
| Control (Kontrol) | 4,80 | `[Ölçülen]` |
| Efficiency (Verimlilik) | 4,20 | `[Ölçülen]` |
| Services (Hizmetler) | 4,50 | `[Ölçülen]` |
| **Ortalama** | **4,48 / 5,00** | **`[Ölçülen]`** |

---

## 5. Sonuçlar
*(Sorumlu: Ortak)*

- Elde edilen somut iyileştirmelerin özeti (maliyet, gas tasarrufu, kaynak kullanımı, güvenlik ve günlük kullanım ergonomisi).
- Çalışmanın kısıtları (fiziksel ESP32 sensör ağı yerine simülatör kullanılması, yerel Hardhat ağında test edilmesi vb.).
- Gelecek çalışmalar (gerçek MQTT donanım düğümleri, IPFS şifreli depolama, ana ağ veya L2 rollup dağıtımı).

---

## 6. Kaynaklar
*(IEEE Formatı — Aşağıdaki 12 kaynağın tamamı gerçek, hakemli yayınlardır ve hepsi metin içinde atıf almıştır.)*

[1] W. N. Hidayat, O. S. Hakim, S. Sukaridhoto, M. A. Zainuddin, A. Prayudi, C. Arissabarno, Z. M. Achmad, and R. P. N. Budiarti, “Digital Twin System for Smart Buildings Integrated with Blockchain and Mixed Reality Technology,” in *2024 IEEE International Symposium on Consumer Technology (ISCT)*, 2024, pp. 339–345, doi: 10.1109/ISCT62336.2024.10791262.

[2] A. Verma, S. Prakash, V. Srivastava, A. Kumar, and S. C. Mukhopadhyay, “Sensing, Controlling, and IoT Infrastructure in Smart Building: A Review,” *IEEE Sensors Journal*, 2019, doi: 10.1109/JSEN.2019.2922409.

[3] C. Stolojescu-Crisan, C. Crisan, and B. P. Butunoi, “An IoT-Based Smart Home Automation System,” *Sensors*, vol. 21, no. 11, 2021, doi: 10.3390/s21113784.

[4] K. Siountri, E. Skondras, and D. D. Vergados, “Developing Smart Buildings Using Blockchain, Internet of Things, and Building Information Modeling,” *International Journal of Interdisciplinary Telecommunications and Networking*, vol. 12, no. 3, 2020, doi: 10.4018/ijitn.2020070101.

[5] A. Rahman, M. K. Nasir, Z. Rahman, A. Mosavi, S. Shahab, and B. Minaei-Bidgoli, “DistBlockBuilding: A Distributed Blockchain-Based SDN-IoT Network for Smart Building Management,” *IEEE Access*, vol. 8, 2020, doi: 10.1109/ACCESS.2020.3012435.

[6] C. Arissabarno et al., “Blockchain Integration for Mixed Reality Based Smart Lab Systems,” in *IES 2023 - International Electronics Symposium*, 2023, doi: 10.1109/IES59143.2023.10242494.

[7] F. Toreh, M. Ruswiansari, R. P. Nourma Budiarti, S. Sukaridhoto, C. Arissabarno, and A. Prayudi, “Implementation of Smart Lab Using Speech Recognition in Indonesian Language to Control IoT Devices Integrated with Mixed Reality,” in *International Conference on Electrical Engineering, Computer Science and Informatics (EECSI)*, 2023, doi: 10.1109/EECSI59885.2023.10295878.

[8] K. Hanfati, S. Sukaridhoto, D. K. Basuki, R. P. N. Budiarti, E. D. Fajrianti, and I. A. Al Hafidz, “Design and Implementation of WebXR Health Learning Module Application,” in *IES 2022 - International Electronics Symposium*, 2022, doi: 10.1109/IES55876.2022.9888325.

[9] H. Sadri, I. Yitmen, L. C. Tagliabue, F. Westphal, A. Tezel, A. Taheri, and G. Šibenik, “Integration of Blockchain and Digital Twins in the Smart Built Environment Adopting Disruptive Technologies—A Systematic Review,” *Sustainability*, vol. 15, no. 4, 2023, doi: 10.3390/su15043713.

[10] B. Liu, X. Yao, K. Guo, and P. Zhu, “Consortium Blockchain Based Lightweight Message Authentication and Auditing in Smart Home,” *IEEE Access*, 2023, doi: 10.1109/ACCESS.2023.3293401.

[11] A. Gono, I. Pisařovic, M. Zejda, J. Landa, and D. Procházka, “Improving IoT Management with Blockchain: Smart Home Access Control,” *European Journal of Business Science and Technology*, 2024, doi: 10.11118/ejobsat.2024.012.

[12] B. I. Alabdullah, H. Ansar, N. Al Mudawi, A. Alazeb, A. Alshahrani, S. S. Alotaibi, and M. Alsafyani, “Smart Home Automation-Based Hand Gesture Recognition Using Feature Fusion and Recurrent Neural Network,” *Sensors*, vol. 23, no. 17, 2023, doi: 10.3390/s23177523.
