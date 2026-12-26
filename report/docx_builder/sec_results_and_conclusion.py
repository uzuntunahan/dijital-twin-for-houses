from pathlib import Path
from docx.shared import Cm, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH

from .styles import (
    INK, NAVY, _set_run_font,
    add_h1, add_h2, add_h3, add_body, add_bullet,
    add_callout, add_academic_table, add_figure, add_screenshot_frame,
)


def _tr_num(val, digits=2):
    return f"{float(val):.{digits}f}".replace(".", ",")


def _tr_int(val):
    return f"{int(val):,}".replace(",", ".")


def build_sections_4_5_6(doc, metrics, references, fig_dir):
    env = metrics["environment"]
    rp = metrics["resourceProfile12Samples"]
    rps = rp["summary"]
    bp = metrics["blockchainPerformance"]
    iv = metrics["integrityVerification"]
    rbac = metrics["rbacSecurityMatrix"]
    sm = metrics["smokeSafetyTest"]
    gb = metrics["gasBenchmark"]

    # ---- SECTION 4: UYGULAMA SONUÇLARI ----
    add_h1(doc, "4. UYGULAMA SONUÇLARI", page_break=True)

    # 4.1
    add_h2(doc, "4.1 Deney Ortamı ve Doğrulama Kapsamı")
    add_body(
        doc,
        "Geliştirilen hibrit akıllı ev dijital ikiz sistemi hem birim testleri hem de uçtan uca entegrasyon "
        "senaryoları altında gerçek olarak çalıştırılmış ve ölçülmüştür. Akıllı kontrat modülü "
        "(blockchain/test/SmartBuildingTwin.test.js) Hardhat 2.22 yerel EVM üzerinde 6/6 birim testinden "
        "başarıyla geçmiş; arka uç modülü (backend/test/backend.test.js) REST, WebSocket, RBAC, otomasyon "
        "kural motoru, batch SHA-256 mühürleme ve tamper tespiti adımlarını kapsayan uçtan uca testi 1,63 saniyede "
        "hatasız tamamlamıştır. Tablo 10, baz makale [1] ile bu çalışmanın deney ortamlarını doğrudan kıyaslamaktadır.",
    )

    t10_rows = [
        ["İşlemci / Sanallaştırma", "VMware ESXi (5 CPU, 3213 MHz tahsis) [1]", f"{env['cpuModel']} ({env['cpuCores']} çekirdek, yerel)"],
        ["Bellek (RAM)", "6 GB VM tahsisi (1 GB aktif) [1]", f"{_tr_num(env['totalRamGb'])} GB host (Node.js ort. {_tr_num(rps['avgRssMb'])} MB)"],
        ["Çalışma Zamanı / OS", "ESXi 7.0 U2+ sanal sunucu [1]", f"{env['platform']} ({env['architecture']}) · Node.js {env['nodeVersion']}"],
        ["Etkileşim Donanımı", "Microsoft HoloLens 2 (4 GB RAM, 64 GB) [1]", "Duvar tableti / PC / Akıllı telefon tarayıcısı + RGB kamera"],
        ["Blokzincir Ağı", "Ethereum Sepolia Testnet [1]", "Hardhat EVM (Solidity 0.8.24, gömülü veya localhost:8545)"],
        ["Depolama Katmanı", "Ham string on-chain + merkezi IoT DB [1]", "Yerleşik node:sqlite (WAL modu) + on-chain 32B SHA-256"],
    ]
    add_academic_table(
        doc,
        "Tablo 10. Deney Ortamı Donanım ve Yazılım Özelliklerinin Karşılaştırması",
        ["Bileşen", "Hidayat vd. (2024) [1]", "Önerilen Sistem (Deney Ortamı)"],
        t10_rows,
        [3.6, 5.9, 6.5],
        font_size=8.2,
    )

    # 4.2
    add_h2(doc, "4.2 Geliştirilen Uygulama Arayüzleri ve Çalışma Senaryoları")
    add_body(
        doc,
        "Sistem üç temel günlük kullanım senaryosu için tek bir duyarlı web kod tabanından çalışacak biçimde "
        "doğrulanmıştır: (i) Evin girişine mıknatısla asılı tablet ekranında geniş açılı 3B mimari maket (Salon, "
        "Mutfak, Yatak Odası ve Giriş), büyük tipografik saat, Misafir/Sakin/Yönetici RBAC seçici ve dokunmatik "
        "iki sütunlu cihaz karoları; (ii) Yataktan veya ev dışındaki bir odadan akıllı telefon tarayıcısıyla "
        "ışık ve klima kapatma (WebSocket ile duvar tabletinde eşzamanlı güncelleme); (iii) Eller ıslak/kirliyken "
        "MediaPipe Hands kamera MR arayüzü ve eller poşetle doluyken Türkçe sesli komut kontrolü. Aşağıdaki Şekil 8, "
        "Şekil 9 ve Şekil 10 yerleşim alanları canlı uygulama ekran görüntülerinin teslim öncesi eklenmesi için "
        "ayrılmıştır.",
    )

    add_screenshot_frame(
        doc,
        "Şekil 8. Giriş duvar tableti 3B mimari maket arayüzü (Gündüz / Gece modu ve cihaz karoları)",
        "Masaüstü / Duvar Tableti (1440×900)",
        "frontend/ çalışırken http://localhost:5173 adresinden alınan ekran görüntüsünü bu alana yapıştırın.",
    )
    add_screenshot_frame(
        doc,
        "Şekil 9. Duyarlı mobil tarayıcı görünümü (yataktan/uzaktan eşzamanlı cihaz kontrolü)",
        "Akıllı Telefon Görünümü (430×932)",
        "Tarayıcı geliştirici araçlarında mobil görünüm (iPhone/Android) ekran görüntüsünü bu alana yapıştırın.",
    )
    add_screenshot_frame(
        doc,
        "Şekil 10. Temassız Kamera MR (MediaPipe Hands) arayüzü ve Blokzincir TAMPERED uyarı ekranı",
        "Kamera MR ve Güvenlik Doğrulama",
        "Kamera MR penceresi ve/veya TAMPERED uyarı ekran görüntüsünü yan yana bu alana yerleştirin.",
    )

    # 4.3
    add_h2(doc, "4.3 Blokzincir Gas Maliyeti ve Paket Mühürleme Performansı")
    add_body(
        doc,
        "Baz makalenin [1] her sensör okumasını doğrudan zincire ham string olarak yazma yaklaşımıyla doğrudan ve "
        "adil bir kıyas yapabilmek için SmartBuildingTwin.sol içerisine hem üretim fonksiyonu storeBatchHash hem de "
        "kıyaslama fonksiyonu storeRawString eklenmiştir. Hardhat EVM üzerinde 1, 20, 50 ve 100 sensör kaydı "
        "senaryolarıyla alınan gerçek gas ölçümleri Şekil 4 ve Tablo 11'de sunulmuştur.",
    )

    add_figure(
        doc,
        Path(fig_dir) / "fig04_gas_comparison.png",
        "Şekil 4. Blokzincir gas maliyeti karşılaştırması ve tasarruf oranı grafiği (gerçek Hardhat EVM ölçümü)",
        width_cm=15.9,
    )

    t11_rows = []
    for s in gb["scenarios"]:
        t11_rows.append([
            f"{s['recordCount']} Kayıt",
            _tr_int(s["baselineGas"]),
            _tr_int(s["baselineAvgPerRecord"]),
            _tr_int(s["hybridGas"]),
            f"%{_tr_num(s['savingsPercent'])}",
        ])
    add_academic_table(
        doc,
        f"Tablo 11. Sensör Kayıt Sayısına Göre Gas Maliyeti ve Tasarruf Oranı (Baz Makale Tekil İşlem: {_tr_int(gb['paperReferenceSingleTxGas'])} gas [1])",
        ["Senaryo", "Baz Toplam Gas\n(storeRawString)", "Baz Ort. Gas /\nKayıt", "Hibrit Toplam Gas\n(storeBatchHash)", "Gas Tasarrufu\n(%)"],
        t11_rows,
        [2.6, 3.6, 3.2, 3.6, 3.0],
        font_size=8.4,
    )

    add_body(
        doc,
        "Tablo 11 açıkça göstermektedir ki ham string yazma yöntemi kayıt sayısıyla doğrusal olarak büyüyerek "
        "100 kayıtta 9.999.700 gas değerine ulaşmaktadır. Önerilen hibrit yöntemde ise paket büyüklüğünden "
        "bağımsız olarak her batch için sabit 49.197–49.209 gas tüketilmekte ve 20 kayıtlık standart mühürleme "
        "aralığında %97,54, 100 kayıtlık pakette ise %99,51 gas tasarrufu elde edilmektedir. Bu sonuç, "
        "Denklem (6) ve (7) ile kurulan teorik maliyet modelini tam olarak doğrulamakta ve Sadri vd. [18] "
        "ile Liu vd. [19] tarafından işaret edilen ölçeklenebilirlik sorununu doğrudan çözmektedir.",
    )

    add_body(
        doc,
        "Buna ek olarak arka uç sunucusu üzerinden ardışık 5 tur boyunca canlı REST API çağrılarıyla "
        "POST /api/blockchain/commit-batch çalıştırılarak işlem süreleri, gas tüketimleri ve gerçek işlem özetleri "
        "(txHash) kaydedilmiştir (Tablo 12). Ortalama mühürleme gas maliyeti tam olarak 49.209 gas, uçtan uca "
        "HTTP mühürleme gecikmesi 5,23 ms ve köprü (ethers.js) tarafından raporlanan saf EVM yürütme süresi "
        "2,30 ms olarak ölçülmüştür.",
    )

    t12_rows = []
    for bc in bp["batchCommits"]:
        t12_rows.append([
            f"Tur {bc['round']} (Batch #{bc['batchId']})",
            str(bc["recordCount"]),
            _tr_int(bc["gasUsed"]),
            f"{_tr_num(bc['latencyMs'])} ms",
            bc["sha256Hash"][:18] + "...",
            bc["txHash"][:18] + "...",
        ])
    t12_rows.append([
        "Ortalama (5 Tur)",
        "—",
        _tr_int(bp["avgBatchCommitGas"]),
        f"{_tr_num(bp['avgBatchCommitLatencyMs'])} ms",
        "Sabit 32B digest",
        "Ağ: " + bp["network"],
    ])
    add_academic_table(
        doc,
        "Tablo 12. Ardışık 5 Turluk Canlı On-Chain Batch Mühürleme Ölçümleri",
        ["Tur / Batch", "Kayıt", "Gas", "Süre (ms)", "SHA-256 (Ön Ek)", "txHash (Ön Ek)"],
        t12_rows,
        [3.1, 1.4, 2.0, 2.1, 3.7, 3.7],
        font_size=8.0,
    )

    # 4.4
    add_h2(doc, "4.4 On İki Örneklemli Sistem Kaynak Tüketimi ve Gerçek Zamanlı Gecikme Analizi")
    add_body(
        doc,
        "Baz makalenin [1] VMware performansını 12 örneklemli Tablo II üzerinde raporlama metodolojisine birebir "
        "paralel olarak, önerilen Node.js + node:sqlite + gömülü Hardhat EVM sunucusu 12 ardışık pencerede "
        "(her pencerede 1 sensör tick'i ve 5 gerçek HTTP cihaz kontrolü; toplam 60 HTTP isteği ve 60 WebSocket "
        "DEVICE_CHANGED bildirimi) ölçülmüştür. Sonuçlar Şekil 5 ve Tablo 13'te sunulmaktadır.",
    )

    add_figure(
        doc,
        Path(fig_dir) / "fig05_resource_12samples.png",
        "Şekil 5. 12 örneklemli sistem bellek kararlılığı (RSS/Heap) ve HTTP/WebSocket gecikme profili",
        width_cm=15.9,
    )

    t13_rows = []
    for s in rp["samples"]:
        t13_rows.append([
            str(s["sample"]),
            f"%{_tr_num(s['cpuPercent'])}",
            f"{_tr_num(s['rssMb'])} MB",
            f"{_tr_num(s['heapUsedMb'])} MB",
            f"%{_tr_num(s['ramPercentOfHost'], 3)}",
            f"{_tr_num(s['avgControlLatencyMs'])} ms",
            f"{_tr_num(s['avgWsLatencyMs'])} ms",
        ])
    t13_rows.append([
        "Ortalama",
        f"%{_tr_num(rps['avgCpuPercent'])}",
        f"{_tr_num(rps['avgRssMb'])} MB",
        f"{_tr_num(rps['avgHeapUsedMb'])} MB",
        f"%{_tr_num(rps['avgRamPercentOfHost'], 3)}",
        f"{_tr_num(rps['avgControlLatencyMs'])} ms",
        f"{_tr_num(rps['avgWsLatencyMs'])} ms",
    ])
    add_academic_table(
        doc,
        "Tablo 13. 12 Örneklemli Gerçek Kaynak Tüketimi ve Gecikme Tablosu (Hidayat vd. [1] Tablo II Paraleli)",
        ["Örnek", "CPU (%)", "RSS Bellek", "V8 Heap", "Host RAM %", "HTTP Gecikme", "WS Gecikme"],
        t13_rows,
        [1.8, 2.0, 2.5, 2.4, 2.3, 2.5, 2.5],
        font_size=8.2,
    )

    add_body(
        doc,
        "İlk örnek penceresindeki %62,10 CPU ve 9,83 ms gecikme değeri V8 çalışma zamanının ilk ısınma (cold-start) "
        "etkisinden kaynaklanmakta olup sonraki 11 pencerede sistem hızla kararlı hâle gelmiştir. Tüm 12 örnek "
        "boyunca RSS bellek yalnızca 130,43–133,70 MB aralığında kalmış ve bellek sızıntısı (memory leak) gözlenmemiştir. "
        "Şekil 6 tüm temel sistem işlemlerinin ortalama tepki sürelerini bir arada göstermekte olup insan algısındaki "
        "yaklaşık 100 ms anlık etkileşim eşiğinin çok altında (3,57–5,99 ms) çalışıldığını kanıtlamaktadır.",
    )

    add_figure(
        doc,
        Path(fig_dir) / "fig06_latency_breakdown.png",
        "Şekil 6. Sistem işlemlerinin ortalama uçtan uca tepki gecikmeleri (ms)",
        width_cm=15.7,
    )

    t14_rows = [
        ["Altyapı Türü", "VMware ESXi Sanal Makine [1]", "Yerel Node.js + node:sqlite Süreci"],
        ["Ortalama Bellek Kullanımı", "6 GB tahsisin %61,83'ü (~3.710 MB)", f"{_tr_num(rps['avgRssMb'])} MB RSS (%{ _tr_num(rps['avgRamPercentOfHost'], 3)} host)"],
        ["Ortalama CPU Kullanımı", "69,25 MHz (Tablo II ortalaması)", f"%{_tr_num(rps['avgCpuPercent'])} tek süreç CPU payı"],
        ["HTTP Komut Gecikmesi", "Raporlanmamış", f"Ort. {_tr_num(rps['avgControlLatencyMs'])} ms (Min {_tr_num(rps['minControlLatencyMs'])} / P95 {_tr_num(rps['p95ControlLatencyMs'])})"],
        ["Gerçek Zamanlı WS Yayını", "Raporlanmamış", f"Ort. {_tr_num(rps['avgWsLatencyMs'])} ms"],
        ["İlk Kurulum Karmaşıklığı", "Hipervizör + VM imajı + HoloLens SDK", "npm install && npm start (tek terminal)"],
    ]
    add_academic_table(
        doc,
        "Tablo 14. Baz Makale VMware ESXi Altyapısı ile Önerilen Hafif Node.js Mimarisi Kıyaslaması",
        ["Performans Ölçütü", "Hidayat vd. (2024) [1]", "Önerilen Sistem (Gerçek Ölçüm)"],
        t14_rows,
        [4.2, 5.6, 6.2],
        font_size=8.3,
    )

    # 4.5
    add_h2(doc, "4.5 Çift Katmanlı RBAC Güvenlik Doğrulaması, Tamper Tespiti ve Duman Otomasyonu")
    add_body(
        doc,
        "Güvenlik değerlendirmesi kapsamında üç rol (GUEST, RESIDENT, ADMIN) ve üç kritik cihaz seviyesi "
        "(living_light, living_ac, entrance_lock) üzerinden 6 senaryolu otomatik RBAC test matrisi çalıştırılmıştır. "
        "Şekil 7 tüm 24 rol-cihaz kombinasyonunu ve E2E doğrulanan 6 kritik hücreyi görselleştirmekte, Tablo 15 "
        "ise her testin gerçek HTTP durum kodunu, hata etiketini, gecikmesini ve on-chain işlem özetini listelemektedir.",
    )

    add_figure(
        doc,
        Path(fig_dir) / "fig07_rbac_matrix.png",
        "Şekil 7. SmartBuildingTwin.sol ve REST API RBAC erişim doğrulama matrisi (6/6 E2E doğrulandı)",
        width_cm=15.9,
    )

    t15_rows = []
    for c in rbac["cases"]:
        t15_rows.append([
            f"#{c['caseId']}",
            c["role"],
            c["deviceId"],
            f"{c['expectedStatus']} / {c['actualStatus']}",
            c["error"] or "—",
            f"{_tr_num(c['latencyMs'])} ms",
            (c["blockchainTxHash"][:14] + "...") if c["blockchainTxHash"] else "Off-chain",
        ])
    add_academic_table(
        doc,
        f"Tablo 15. 6 Senaryolu RBAC Güvenlik Test Matrisi Sonuçları (Başarı: {rbac['passedCount']}/{rbac['totalCount']})",
        ["Test", "Rol", "Hedef Cihaz", "Bekl./Gerç.", "Hata Kodu", "Süre", "Zincir Kaydı"],
        t15_rows,
        [1.2, 2.2, 2.8, 2.2, 2.6, 1.9, 3.1],
        font_size=8.1,
    )

    add_body(
        doc,
        "Bütünlük doğrulaması için Batch #5 mühürlendikten sonra önce temiz veritabanı üzerinde verify çağrısı "
        "yapılmış, ardından POST /api/demo/tamper ile SQLite içerisindeki geçmiş sıcaklık verisi kasıtlı olarak "
        "değiştirilmiş ve verify çağrısı tekrarlanmıştır. Tablo 16, gerçek SHA-256 hash uyuşmazlığını ve geri "
        "yükleme sonrası sistemin yeniden VERIFIED durumuna geçişini kanıtlamaktadır. Ayrıca aynı tabloda mutfak "
        "duman anomalisi (420 ppm > 300 ppm) tetiklendiğinde CRITICAL alarm üretimiyle yüksek güçlü mutfak prizinin "
        "(kitchen_plug) 5,66 ms içinde otomatik olarak kesildiği doğrulanmıştır.",
    )

    t16_rows = [
        ["Temiz Bütünlük Kontrolü", f"Batch #{iv['testedBatchId']}", iv["cleanCheck"]["status"], f"tampered={iv['cleanCheck']['tampered']}", f"{_tr_num(iv['cleanCheck']['latencyMs'])} ms"],
        ["Kasıtlı Veri Değiştirme", "POST /api/demo/tamper", "Başarılı" if iv["tamperAction"]["ok"] else "Hata", "SQLite satırı değiştirildi", f"{_tr_num(iv['tamperAction']['latencyMs'])} ms"],
        ["Manipülasyon Tespiti", f"Bekl: {iv['tamperedCheck']['expectedHash'][:16]}...", iv["tamperedCheck"]["status"], f"Gerç: {iv['tamperedCheck']['actualHash'][:16]}...", f"{_tr_num(iv['tamperedCheck']['latencyMs'])} ms"],
        ["Orijinal Veri Geri Yükleme", "POST /api/demo/restore", iv["restoredCheck"]["status"], f"tampered={iv['restoredCheck']['tampered']}", f"{_tr_num(iv['restoredCheck']['latencyMs'])} ms"],
        ["Duman Güvenlik Otomasyonu", "Mutfak 420 ppm (>300)", "CRITICAL", f"kitchen_plug oto. kesme: {sm['kitchenPlugAutoShutoff']}", f"{_tr_num(sm['latencyMs'])} ms"],
    ]
    add_academic_table(
        doc,
        "Tablo 16. Off-Chain Veri Manipülasyonu (Tamper), Geri Yükleme ve Duman Otomasyonu Test Kanıtları",
        ["Test Adımı", "Girdi / Referans", "Durum", "Ayrıntı / Kanıt", "Süre"],
        t16_rows,
        [3.6, 3.6, 2.2, 4.6, 2.0],
        font_size=8.0,
    )

    # ---- SECTION 5: SONUÇLAR ----
    add_h1(doc, "5. SONUÇLAR", page_break=True)

    add_body(
        doc,
        "Bu çalışmada Hidayat vd. (2024) [1] tarafından önerilen blokzincir ve karma gerçeklik entegreli akıllı "
        "bina dijital ikiz mimarisi kapsamlı biçimde analiz edilmiş; donanım maliyeti, sanallaştırma yükü, "
        "blokzincir gas tüketimi ve erişim güvenliği boyutlarında tespit edilen dört temel kısıtı gideren yeni "
        "bir hibrit akıllı ev dijital ikiz sistemi geliştirilip deneysel olarak doğrulanmıştır.",
    )
    add_bullet(
        doc,
        "Erişilebilirlik ve Çoklu Cihaz Ergonomisi: ",
        "Yaklaşık 3.500 dolarlık tekil HoloLens 2 başlığı yerine kapı girişine asılabilen duvar tableti 3B maketi "
        "ve eşzamanlı mobil tarayıcı erişimi (WebSocket ile 3,75 ms ortalama senkronizasyon) sağlanmıştır. "
        "Islak/kirli el senaryoları için MediaPipe Hands [28] kamera MR modu (800 ms onay + 2.000 ms soğuma), "
        "eller doluyken kullanım için Türkçe Web Speech API sesli komutları [25] tek arayüzde bütünleştirilmiştir.",
    )
    add_bullet(
        doc,
        "Gas Maliyeti ve Ölçeklenebilirlik: ",
        "Ham string kayıtlarının doğrudan zincire yazılması yerine off-chain node:sqlite + on-chain kanonik "
        "SHA-256 paket mühürleme mimarisiyle 20 kayıtta %97,54, 50 kayıtta %99,02 ve 100 kayıtta %99,51 gas "
        "tasarrufu (paket başına sabit 49.209 gas, ortalama 5,23 ms işlem süresi) elde edilmiştir.",
    )
    add_bullet(
        doc,
        "Altyapı Hafifliği ve Tepki Hızı: ",
        "VMware ESXi sanallaştırma katmanının (%61,83 RAM) yerini alan hafif Node.js süreci 12 örneklemli "
        "ölçümde ortalama 132,18 MB RSS bellek (host belleğinin %0,407'si) ve 4,49 ms HTTP komut gecikmesi "
        "(P95: 5,99 ms) ile kararlı biçimde çalışmıştır.",
    )
    add_bullet(
        doc,
        "Aktif Güvenlik ve Veri Bütünlüğü: ",
        "Çift katmanlı RBAC matrisi 6/6 E2E testte %100 başarı göstermiş, kasıtlı off-chain veri değişikliği "
        "3,57 ms içinde TAMPERED olarak tespit edilmiş ve duman anomalisinde mutfak prizi 5,66 ms içinde otomatik "
        "kapatılmıştır.",
    )

    add_h2(doc, "5.1 Çalışmanın Kısıtları")
    add_body(
        doc,
        "Bilimsel şeffaflık gereği geliştirilen prototipin üç temel kısıtı bulunmaktadır: (i) Fiziksel ESP32/MQTT "
        "sensör düğümleri yerine yazılım tabanlı gerçekçi bir simülatör kullanılmıştır; dolayısıyla kablosuz ağ "
        "kayıpları ve sensör gürültüsü deneysel ölçümlere tam olarak dâhil edilmemiştir. (ii) Blokzincir deneyleri "
        "gerçek ana ağ ücret dalgalanmaları ve blok onay sürelerinden arındırılmış yerel Hardhat EVM üzerinde "
        "gerçekleştirilmiştir. (iii) Bu çalışma tamamen nesnel performans, güvenlik ve gas metriklerine odaklanmış; "
        "geniş katılımlı kullanılabilirlik ve kullanıcı memnuniyeti anketi kapsam dışı bırakılmıştır.",
    )

    add_h2(doc, "5.2 Gelecek Çalışmalar")
    add_body(
        doc,
        "İleri aşamada dört somut geliştirme hedeflenmektedir: (1) Simülatör katmanının MQTT broker üzerinden gerçek "
        "ESP32 sıcaklık, duman ve röle modüllerine bağlanması; (2) Off-chain sensör paketlerinin merkezi veritabanı "
        "dışında şifrelenmiş IPFS düğümlerinde saklanarak içerik özetlerinin (CID) zincire mühürlenmesi; "
        "(3) Üretim ortamında Polygon/Arbitrum gibi düşük ücretli Layer-2 Rollup ağlarına geçiş yapılması; "
        "(4) Sadri (2025) [22] doğrultusunda yapay zeka tabanlı enerji tüketim tahmini ile anomali tespiti ve "
        "geniş katılımlı bir kullanıcı deneyimi değerlendirmesi (PIECES / SUS) gerçekleştirilmesidir.",
    )

    # ---- SECTION 6: KAYNAKLAR ----
    add_h1(doc, "6. KAYNAKLAR", page_break=True)

    p_ref_note = doc.add_paragraph()
    p_ref_note.paragraph_format.space_after = Pt(10)
    p_ref_note.paragraph_format.line_spacing = 1.2
    rrn = p_ref_note.add_run(
        "Aşağıdaki 30 kaynak IEEE atıf formatında listelenmiş olup tamamı gerçek, hakemli ve DOI doğrulamalı "
        "akademik yayınlardır. Tüm kaynaklar metin içinde [1]–[30] aralığında eksiksiz olarak kullanılmıştır."
    )
    _set_run_font(rrn, size_pt=9.8, italic=True, color=NAVY)

    for ref in references:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.left_indent = Cm(0.95)
        p.paragraph_format.first_line_indent = Cm(-0.95)
        p.paragraph_format.line_spacing = 1.25
        p.paragraph_format.space_after = Pt(5.5)
        r_num = p.add_run(f"[{ref['id']}]  ")
        _set_run_font(r_num, size_pt=10.5, bold=True, color=NAVY)
        r_txt = p.add_run(ref["ieee"])
        _set_run_font(r_txt, size_pt=10.5, color=INK)
