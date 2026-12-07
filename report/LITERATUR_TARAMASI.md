# Literatür Taraması ve Kaynak Doğrulama Rehberi

Bu doküman, raporda kullanılacak **12 gerçek, hakemli ve DOI doğrulamalı akademik kaynağı** tematik başlıklar altında toplar.  
**Önemli Akademik Kural:** Hocanız tüm atıfların gerçek ve metin içinde kullanılmış olmasını şart koştuğu için aşağıdaki DOI bağlantılarını açıp kendi okuma notlarınızı doğruladıktan sonra rapor metnine son halini verin.

---

## İki Kişilik Okuma ve Doğrulama Dağılımı

| Sorumlu | Odak Alanı | Atanan Kaynaklar |
| :--- | :--- | :--- |
| **Kişi A** | 3B Görselleştirme, Karma Gerçeklik (MR/WebXR), Temassız El Hareketi ve Sesli Kontrol | `[1]`, `[6]`, `[7]`, `[8]`, `[12]` |
| **Kişi B** | Akıllı Bina IoT Altyapısı, Dijital İkiz, Hibrit (Off-Chain/On-Chain) Blokzincir ve RBAC Erişim Kontrolü | `[2]`, `[3]`, `[4]`, `[5]`, `[9]`, `[10]`, `[11]` |

---

## 1. Baz Makale (Doğrudan İyileştirilen Temel Çalışma)

### `[1]` Hidayat vd. (2024) — *IEEE ISCT*
* **Künye:** W. N. Hidayat, O. S. Hakim, S. Sukaridhoto, M. A. Zainuddin, A. Prayudi, C. Arissabarno, Z. M. Achmad, and R. P. N. Budiarti, “Digital Twin System for Smart Buildings Integrated with Blockchain and Mixed Reality Technology,” in *2024 IEEE International Symposium on Consumer Technology (ISCT)*, 2024, pp. 339–345.
* **DOI:** https://doi.org/10.1109/ISCT62336.2024.10791262 *(Klasördeki PDF: `kaynaklar/Digital_Twin_System_for_Smart_Buildings_Integrated_261018_210832.pdf`)*
* **Odak:** HoloLens 2 (Unity/MRTK) + Sweet Home 3D + VMware ESXi üzerinde IoT platformu + Ethereum Sepolia akıllı kontratı.
* **Güçlü Yön:** 3 katmanlı bütüncül mimari ve 20 kullanıcıyla PIECES çerçevesinde 4,48/5 memnuniyet skoru.
* **Tespit Edilen Kısıtlar:** Pahalı MR gözlüğü bağımlılığı, VMware sanallaştırma yükü (ort. %61,83 RAM), her IoT verisini zincire ham string olarak yazma (57.590 gas), hex veriyi şifreli varsayma ve RBAC eksikliği.
* **Bizim Çalışmaya Katkısı:** Tüm sistem mimarimizin doğrudan başlangıç noktasıdır; 4 temel kısıtının her birine somut çözüm ve sayısal kıyaslama üretiyoruz.

---

## 2. Akıllı Bina/Ev IoT ve Dijital İkiz Altyapıları

### `[2]` Verma vd. (2019) — *IEEE Sensors Journal*
* **Künye:** A. Verma, S. Prakash, V. Srivastava, A. Kumar, and S. C. Mukhopadhyay, “Sensing, Controlling, and IoT Infrastructure in Smart Building: A Review,” *IEEE Sensors Journal*, 2019.
* **DOI:** https://doi.org/10.1109/JSEN.2019.2922409
* **Odak:** Akıllı binalarda algılama, kontrol katmanları ve IoT iletişim altyapılarının kapsamlı derlemesi.
* **Güçlü Yön:** Sensör türleri, enerji yönetimi ve otomasyon gereksinimlerini net sınıflandırır.
* **Kısıt:** Blokzincir bütünlüğü veya 3B/MR kullanıcı etkileşimi sunmaz.
* **Bizim Çalışmaya Katkısı:** Giriş bölümünde IoT sensör katmanının temel gereksinimlerini (sıcaklık, nem, enerji, duman/güvenlik) dayandırmak için kullanılır.

### `[3]` Stolojescu-Crisan vd. (2021) — *Sensors (MDPI)*
* **Künye:** C. Stolojescu-Crisan, C. Crisan, and B. P. Butunoi, “An IoT-Based Smart Home Automation System,” *Sensors*, vol. 21, no. 11, 2021.
* **DOI:** https://doi.org/10.3390/s21113784
* **Odak:** Akıllı ev cihazlarının uzaktan izlenmesi ve kontrolü için IoT otomasyon prototipi.
* **Güçlü Yön:** Pratik ev otomasyonu kuralları ve düşük maliyetli mimari.
* **Kısıt:** 3B dijital ikiz, temassız MR etkileşimi ve blokzincir tabanlı değişmez denetim izi yoktur.
* **Bizim Çalışmaya Katkısı:** Klasik 2B ev otomasyonundan 3B dijital ikiz ve blokzincire geçiş ihtiyacını gösterir.

### `[4]` Siountri vd. (2020) — *IJITN*
* **Künye:** K. Siountri, E. Skondras, and D. D. Vergados, “Developing Smart Buildings Using Blockchain, Internet of Things, and Building Information Modeling,” *International Journal of Interdisciplinary Telecommunications and Networking*, vol. 12, no. 3, 2020.
* **DOI:** https://doi.org/10.4018/ijitn.2020070101
* **Odak:** Müze/akıllı bina yönetim sisteminde (BMS) BIM, IoT ve Blokzincir birlikte çalışabilirliği.
* **Güçlü Yön:** Yapısal bina verisi ile IoT güvenliğini mimari düzeyde birleştirir.
* **Kısıt:** Son kullanıcıya yönelik gerçek zamanlı 3B/MR arayüzü ve pratik gas ölçümü eksiktir.
* **Bizim Çalışmaya Katkısı:** Yapı modeli (`houseConfig.json`) ile blokzincir güvenliğinin birlikte çalışabilirliğini destekler.

### `[9]` Sadri vd. (2023) — *Sustainability (MDPI)*
* **Künye:** H. Sadri, I. Yitmen, L. C. Tagliabue, F. Westphal, A. Tezel, A. Taheri, and G. Šibenik, “Integration of Blockchain and Digital Twins in the Smart Built Environment Adopting Disruptive Technologies—A Systematic Review,” *Sustainability*, vol. 15, no. 4, 2023.
* **DOI:** https://doi.org/10.3390/su15043713
* **Odak:** Yapılı çevrede Dijital İkiz ve Blokzincir entegrasyonunu inceleyen 86 çalışmalık sistematik literatür taraması.
* **Güçlü Yön:** Ölçeklenebilirlik, veri bütünlüğü ve yaşam döngüsü yönetimi boşluklarını güncel verilerle ortaya koyar.
* **Kısıt:** Derleme çalışmasıdır; çalışan bir akıllı ev prototipi sunmaz.
* **Bizim Çalışmaya Katkısı:** Blokzincir + Dijital İkiz birleşimindeki "ölçeklenebilirlik ve gerçek zamanlı senkronizasyon" boşluğunu güncel bir kaynakla kanıtlar.

---

## 3. Blokzincir, Hibrit Depolama ve Erişim Kontrolü (RBAC)

### `[5]` Rahman vd. (2020) — *IEEE Access*
* **Künye:** A. Rahman, M. K. Nasir, Z. Rahman, A. Mosavi, S. Shahab, and B. Minaei-Bidgoli, “DistBlockBuilding: A Distributed Blockchain-Based SDN-IoT Network for Smart Building Management,” *IEEE Access*, vol. 8, 2020.
* **DOI:** https://doi.org/10.1109/ACCESS.2020.3012435
* **Odak:** Akıllı bina yönetimi için SDN-IoT ve dağıtık blokzincir tabanlı ağ güvenliği mimarisi.
* **Güçlü Yön:** Ağ düzeyinde saldırı direnci ve merkeziyetsiz doğrulama sağlar.
* **Kısıt:** Son kullanıcı odaklı 3B/MR kontrol arayüzü bulunmaz.
* **Bizim Çalışmaya Katkısı:** Güvenlik katmanının tek başına yeterli olmadığını, sezgisel 3B arayüzle birleşmesi gerektiğini vurgular.

### `[10]` Liu vd. (2023) — *IEEE Access*
* **Künye:** B. Liu, X. Yao, K. Guo, and P. Zhu, “Consortium Blockchain Based Lightweight Message Authentication and Auditing in Smart Home,” *IEEE Access*, 2023.
* **DOI:** https://doi.org/10.1109/ACCESS.2023.3293401
* **Odak:** Akıllı evlerde yoğun veriyi **off-chain** tutup yalnızca hafif doğrulama/denetim özetlerini (hash) **on-chain** saklayan konsorsiyum blokzincir mimarisi.
* **Güçlü Yön:** Zincir şişmesini ve yüksek işlem maliyetini önler; değiştirilmeye karşı denetim izi sunar.
* **Kısıt:** 3B dijital ikiz görselleştirmesi veya temassız arayüz içermez.
* **Bizim Çalışmaya Katkısı:** Bizim **off-chain SQLite + on-chain SHA-256 batch hash** hibrit tasarımımızın doğrudan bilimsel dayanağıdır.

### `[11]` Gono vd. (2024) — *EJOBSAT*
* **Künye:** A. Gono, I. Pisařovic, M. Zejda, J. Landa, and D. Procházka, “Improving IoT Management with Blockchain: Smart Home Access Control,” *European Journal of Business Science and Technology*, 2024.
* **DOI:** https://doi.org/10.11118/ejobsat.2024.012
* **Odak:** Akıllı ev IoT cihazları (ışık, kilit, güvenlik) üzerinde blokzincir destekli erişim kontrolü ve kullanıcı/sunucu imzalı işlem kıyaslaması.
* **Güçlü Yön:** Pratik ev cihazlarında yetki yönetimi ve işlem gecikmesi sorunlarını inceler.
* **Kısıt:** 3B dijital ikiz veya temassız kontrol bileşeni yoktur.
* **Bizim Çalışmaya Katkısı:** Akıllı kontrat tabanlı **RBAC (`ADMIN` / `RESIDENT` / `GUEST`)** ve dış kapı kilidi yetkilendirmemizi literatürle temellendirir.

---

## 4. Karma Gerçeklik (MR/WebXR), El Hareketi ve Sesli Etkileşim

### `[6]` Arissabarno vd. (2023) — *IEEE IES*
* **Künye:** C. Arissabarno et al., “Blockchain Integration for Mixed Reality Based Smart Lab Systems,” in *IES 2023 - International Electronics Symposium*, 2023.
* **DOI:** https://doi.org/10.1109/IES59143.2023.10242494
* **Odak:** MR tabanlı akıllı laboratuvar kontrolünün blokzincir kaydıyla birleştirilmesi.
* **Güçlü Yön:** MR + Blokzincir etkileşiminin ön fizibilitesini sunar.
* **Kısıt:** Özel MR gözlüğü bağımlılığı ve tekil zincir yazım maliyeti.
* **Bizim Çalışmaya Katkısı:** MR etkileşimlerinin blokzincirde denetlenmesi fikrinin öncülüdür.

### `[7]` Toreh vd. (2023) — *IEEE EECSI*
* **Künye:** F. Toreh, M. Ruswiansari, R. P. Nourma Budiarti, S. Sukaridhoto, C. Arissabarno, and A. Prayudi, “Implementation of Smart Lab Using Speech Recognition in Indonesian Language to Control IoT Devices Integrated with Mixed Reality,” in *International Conference on Electrical Engineering, Computer Science and Informatics (EECSI)*, 2023.
* **DOI:** https://doi.org/10.1109/EECSI59885.2023.10295878
* **Odak:** Karma gerçeklik ortamında yerel dilde ses tanıma ile IoT cihaz kontrolü.
* **Güçlü Yön:** Çok kipli (multimodal) sesli komutların kullanıcı hızını artırdığını gösterir.
* **Kısıt:** HoloLens/MR gözlüğü gerektirir.
* **Bizim Çalışmaya Katkısı:** "Eller doluyken Türkçe `Web Speech API` ile kontrol" bonusumuzun literatürdeki karşılığıdır.

### `[8]` Hanfati vd. (2022) — *IEEE IES*
* **Künye:** K. Hanfati, S. Sukaridhoto, D. K. Basuki, R. P. N. Budiarti, E. D. Fajrianti, and I. A. Al Hafidz, “Design and Implementation of WebXR Health Learning Module Application,” in *IES 2022 - International Electronics Symposium*, 2022.
* **DOI:** https://doi.org/10.1109/IES55876.2022.9888325
* **Odak:** Özel donanım gerektirmeyen tarayıcı tabanlı WebXR/3B etkileşimli uygulama geliştirme.
* **Güçlü Yön:** Donanım maliyetini düşürerek tarayıcıdan erişilebilir sürükleyici arayüz sağlar.
* **Kısıt:** Eğitim odaklıdır; IoT ve blokzincir barındırmaz.
* **Bizim Çalışmaya Katkısı:** Pahalı HoloLens 2 yerine tarayıcı tabanlı erişilebilir 3B/MR arayüz yaklaşımımızı destekler.

### `[12]` Alabdullah vd. (2023) — *Sensors (MDPI)*
* **Künye:** B. I. Alabdullah, H. Ansar, N. Al Mudawi, A. Alazeb, A. Alshahrani, S. S. Alotaibi, and M. Alsafyani, “Smart Home Automation-Based Hand Gesture Recognition Using Feature Fusion and Recurrent Neural Network,” *Sensors*, vol. 23, no. 17, 2023.
* **DOI:** https://doi.org/10.3390/s23177523
* **Odak:** Akıllı ev otomasyonunda standart kamera görüntülerinden işaretçisiz (markerless) el hareketi tanıma ile temassız cihaz kontrolü.
* **Güçlü Yön:** Özel eldiven veya pahalı AR/MR başlığı olmadan kamera tabanlı temassız ev kontrolünün etkinliğini kanıtlar.
* **Kısıt:** 3B dijital ikiz veya blokzincir güvenliği içermez.
* **Bizim Çalışmaya Katkısı:** Islak/kirli el senaryosunda standart tablet/web kamerası + `MediaPipe Hands` ile temassız MR kontrolü fikrimizi doğrudan destekler.
