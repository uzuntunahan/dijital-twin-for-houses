from docx.shared import Cm, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

from .styles import (
    NAVY, NAVY_HEX, SLATE, INK, MUTED, BORDER_HEX,
    _set_run_font, add_h1, add_h2, add_h3, add_body, add_bullet,
    add_callout, add_academic_table,
)


def build_cover_and_front(doc, metrics):
    # ---- COVER PAGE ----
    sp_top = doc.add_paragraph()
    sp_top.paragraph_format.space_before = Pt(30)
    sp_top.paragraph_format.space_after = Pt(6)
    sp_top.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_uni = sp_top.add_run("[ÜNİVERSİTE ADI]\n[FAKÜLTE ADI]\n[BÖLÜM ADI]")
    _set_run_font(r_uni, size_pt=12.5, bold=True, color=SLATE)

    p_line = doc.add_paragraph()
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_line.paragraph_format.space_before = Pt(18)
    p_line.paragraph_format.space_after = Pt(38)
    p_line._p.get_or_add_pPr().append(
        parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="12" w:space="6" w:color="{NAVY_HEX}"/></w:pBdr>')
    )
    r_course = p_line.add_run("DİJİTAL DÖNÜŞÜM DERSİ — ARAŞTIRMA VE UYGULAMA MAKALESİ")
    _set_run_font(r_course, size_pt=11, bold=True, color=NAVY)

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.line_spacing = 1.35
    p_title.paragraph_format.space_after = Pt(16)
    rt = p_title.add_run(
        "Blokzincir ve Temassız Karma Gerçeklik Destekli\n"
        "Akıllı Evler İçin Hafif ve Erişilebilir\n"
        "Hibrit Dijital İkiz Sistemi"
    )
    _set_run_font(rt, size_pt=20, bold=True, color=NAVY)

    p_en = doc.add_paragraph()
    p_en.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_en.paragraph_format.line_spacing = 1.25
    p_en.paragraph_format.space_after = Pt(46)
    ren = p_en.add_run(
        "A Lightweight and Accessible Hybrid Digital Twin System for Smart Homes\n"
        "Integrated with Blockchain and Touchless Mixed Reality"
    )
    _set_run_font(ren, size_pt=12.5, italic=True, color=SLATE)

    p_base = doc.add_paragraph()
    p_base.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_base.paragraph_format.space_after = Pt(48)
    rb1 = p_base.add_run("Temel Alınan ve İyileştirilen Referans Çalışma:\n")
    _set_run_font(rb1, size_pt=10.5, bold=True, color=SLATE)
    rb2 = p_base.add_run(
        "Hidayat vd. (2024), \"Digital Twin System for Smart Buildings Integrated with Blockchain "
        "and Mixed Reality Technology\", IEEE ISCT, doi: 10.1109/ISCT62336.2024.10791262 [1]"
    )
    _set_run_font(rb2, size_pt=10, italic=True, color=MUTED)

    p_auth = doc.add_paragraph()
    p_auth.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_auth.paragraph_format.line_spacing = 1.5
    p_auth.paragraph_format.space_after = Pt(34)
    ra_hdr = p_auth.add_run("Hazırlayanlar\n")
    _set_run_font(ra_hdr, size_pt=11, bold=True, color=NAVY)
    ra = p_auth.add_run(
        "[Öğrenci 1 Ad Soyad — Öğrenci No]  (Önyüz, 3B Dijital İkiz, Kamera MR ve Sesli Kontrol)\n"
        "[Öğrenci 2 Ad Soyad — Öğrenci No]  (IoT Backend, SQLite, Akıllı Kontrat ve Benchmark)\n\n"
        "Ders Sorumlusu: [Öğretim Üyesi Unvanı ve Adı Soyadı]"
    )
    _set_run_font(ra, size_pt=11, color=INK)

    p_date = doc.add_paragraph()
    p_date.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_date.paragraph_format.space_before = Pt(30)
    p_date.paragraph_format.space_after = Pt(14)
    rd = p_date.add_run("Aralık 2026")
    _set_run_font(rd, size_pt=12, bold=True, color=NAVY)

    p_note = doc.add_paragraph()
    p_note.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_note._p.get_or_add_pPr().append(
        parse_xml(f'<w:pBdr {nsdecls("w")}><w:top w:val="single" w:sz="4" w:space="6" w:color="{BORDER_HEX}"/></w:pBdr>')
    )
    rn = p_note.add_run(
        "Özgünlük Beyanı: Bu makale ve eşlik eden yazılım uygulaması tamamen Dijital Dönüşüm dersi için "
        "özgün olarak geliştirilmiş olup başka hiçbir derste, projede veya platformda kullanılmamıştır."
    )
    _set_run_font(rn, size_pt=9.5, italic=True, color=MUTED)

    # ---- SECTION 1: ÖZET & ABSTRACT ----
    add_h1(doc, "1. ÖZET", page_break=True)

    rp = metrics["resourceProfile12Samples"]["summary"]
    bp = metrics["blockchainPerformance"]
    iv = metrics["integrityVerification"]
    sm = metrics["smokeSafetyTest"]

    add_body(
        doc,
        "Nesnelerin İnterneti (IoT), Dijital İkiz (Digital Twin), Blokzincir ve Karma Gerçeklik (Mixed Reality — MR) "
        "teknolojilerinin akıllı bina ve akıllı ev ekosistemlerinde birleştirilmesi; enerji verimliliği, gerçek zamanlı "
        "izleme, veri bütünlüğü ve kullanıcı etkileşimi açısından yeni olanaklar sunmaktadır [1]. Bununla birlikte "
        "literatürdeki referans çalışma olan Hidayat vd. (2024) [1] yaklaşımı incelendiğinde dört temel uygulama kısıtı "
        "öne çıkmaktadır: (i) yaklaşık 3.500 ABD doları düzeyinde yüksek maliyetli ve tekil kullanıcıya bağlı Microsoft "
        "HoloLens 2 başlık bağımlılığı, (ii) IoT platformunu çalıştırmak için kullanılan VMware ESXi sanal makinesinin "
        "getirdiği ağır bellek tüketimi (6 GB tahsis ve ortalama %61,83 RAM kullanımı), (iii) her IoT sensör okumasının "
        "ham metin (string) biçiminde doğrudan Ethereum zincirine yazılması nedeniyle ölçeklenebilirliğin düşmesi ve "
        "on-chain verinin şifreli varsayılması, (iv) rol tabanlı erişim kontrolü (RBAC) ile aktif güvenlik otomasyonunun "
        "eksikliği.",
    )
    add_body(
        doc,
        "Bu çalışmada söz konusu kısıtları gidermek amacıyla üç katmanlı, hafif ve donanım bağımsız bir hibrit "
        "akıllı ev dijital ikiz sistemi tasarlanmış ve uçtan uca geliştirilmiştir. Kullanıcı etkileşim katmanında "
        "pahalı başlık yerine evin girişine mıknatısla asılabilen duvar tableti senaryosuna ve eşzamanlı mobil tarayıcı "
        "erişimine (yataktan veya uzaktan kontrol) uygun React 18 ve Three.js tabanlı 3B mimari maket geliştirilmiştir. "
        "Günlük dokunmatik kullanıma ek olarak, ellerin ıslak veya kirli olduğu mutfak/hijyen senaryoları için standart "
        "web kamerası ve MediaPipe Hands [28] tabanlı 21 eklem noktalı temassız MR el hareketi modu (800 ms sabit tutma "
        "onayı ve 2.000 ms soğuma kilidi ile) ve ellerin doluyken kontrol edilebilmesi için Türkçe Web Speech API sesli "
        "komut modülü sisteme bütünleştirilmiştir. Altyapı katmanında VMware sanallaştırması yerine düşük kaynak tüketimli "
        "yerel Node.js (Express, WebSocket ve yerleşik node:sqlite WAL modu) sunucusu ile 4 oda ve 8 cihaz için gerçek "
        "zamanlı sensör simülatörü ve yangın/enerji kural motoru kurulmuştur. Güvenlik katmanında ise ham sensör verileri "
        "zincir dışında (off-chain) saklanarak 20 kayıtlık paketlerin kanonik SHA-256 özetleri Ethereum/Hardhat yerel "
        "ağındaki SmartBuildingTwin.sol akıllı kontratına mühürlenmiş, kritik kapı kilidi ve güvenlik olayları için çift "
        "katmanlı RBAC (Misafir, Ev Sakini ve Yönetici) denetimi uygulanmıştır.",
    )
    add_body(
        doc,
        f"Gerçekleştirilen deneysel değerlendirmeler, önerilen hibrit yöntemin baz makaledeki ham metin yazma "
        f"yaklaşımına kıyasla 20 kayıtta %97,54, 50 kayıtta %99,02 ve 100 kayıtta %99,51 gas tasarrufu sağladığını "
        f"(paket başına sabit {bp['avgBatchCommitGas']:,} gas, ortalama {str(bp['avgBatchCommitLatencyMs']).replace('.', ',')} ms "
        f"mühürleme süresi) göstermektedir. On iki örneklemli kaynak profilinde sunucu süreci ortalama "
        f"{str(rp['avgRssMb']).replace('.', ',')} MB RSS bellek (sistem belleğinin %{str(rp['avgRamPercentOfHost']).replace('.', ',')}'i) "
        f"ve {str(rp['avgHeapUsedMb']).replace('.', ',')} MB V8 yığın belleği tüketmiştir. Toplam 60 HTTP kontrol isteğinde "
        f"ortalama gecikme {str(rp['avgControlLatencyMs']).replace('.', ',')} ms (P95: {str(rp['p95ControlLatencyMs']).replace('.', ',')} ms), "
        f"WebSocket istemci bildirim gecikmesi ise {str(rp['avgWsLatencyMs']).replace('.', ',')} ms olarak ölçülmüştür. "
        f"Altı senaryolu RBAC güvenlik matrisinin tamamı (%100) başarıyla geçmiş, off-chain veritabanında yapılan kasıtlı "
        f"bir manipülasyon {str(iv['tamperedCheck']['latencyMs']).replace('.', ',')} ms içinde TAMPERED olarak yakalanmış "
        f"ve mutfak duman eşiği aşıldığında (420 ppm) yüksek güçlü prizin otomatik güvenlik kesmesi "
        f"{str(sm['latencyMs']).replace('.', ',')} ms içinde gerçekleşmiştir.",
    )

    p_kw = doc.add_paragraph()
    p_kw.paragraph_format.space_before = Pt(4)
    p_kw.paragraph_format.space_after = Pt(14)
    rkw1 = p_kw.add_run("Anahtar Kelimeler: ")
    _set_run_font(rkw1, size_pt=11, bold=True, color=NAVY)
    rkw2 = p_kw.add_run(
        "Dijital İkiz, Akıllı Ev, Hibrit Blokzincir, Karma Gerçeklik, MediaPipe Hands, "
        "Rol Tabanlı Erişim Kontrolü (RBAC), SHA-256 Veri Bütünlüğü."
    )
    _set_run_font(rkw2, size_pt=11, italic=True, color=SLATE)

    add_h2(doc, "ABSTRACT")
    add_body(
        doc,
        "Integrating Digital Twin, Blockchain, and Mixed Reality (MR) technologies into smart buildings promises "
        "enhanced energy efficiency, auditability, and intuitive control [1]. However, the baseline framework proposed "
        "by Hidayat et al. (2024) [1] faces four critical deployment barriers: (i) dependency on expensive, single-user "
        "Microsoft HoloLens 2 headsets; (ii) heavy virtualization overhead from VMware ESXi (6 GB allocation and 61.83% "
        "average RAM utilization); (iii) unsustainable gas consumption caused by storing every raw IoT reading string "
        "directly on Ethereum while mislabeling hexadecimal calldata as encrypted; and (iv) the absence of smart-contract "
        "Role-Based Access Control (RBAC) and active safety automation. This article presents a lightweight, accessible, "
        "three-layer hybrid Digital Twin architecture for smart homes. The interaction layer replaces proprietary headsets "
        "with a responsive web-based 3D architectural maquette designed simultaneously for a magnetic wall-mounted entrance "
        "tablet and personal smartphones, complemented by touchless webcam-based MR hand gestures (MediaPipe Hands [28] "
        "with an 800 ms hold-to-confirm state machine and 2,000 ms cooldown) for wet/dirty hands and Turkish voice commands "
        "(Web Speech API) for hands-full scenarios. The IoT layer runs on a compact local Node.js process with Express, "
        "WebSocket, and built-in node:sqlite (WAL mode) executing automated fire and energy rules across 4 rooms and "
        "8 devices. The security layer keeps raw telemetry off-chain and seals canonical SHA-256 batch digests onto a "
        "Solidity smart contract (SmartBuildingTwin.sol) deployed on Hardhat EVM alongside dual-layer RBAC (GUEST, "
        "RESIDENT, ADMIN). Experimental evaluation demonstrates 97.54% (20 records), 99.02% (50 records), and 99.51% "
        "(100 records) gas savings over raw on-chain string storage at a constant 49,209 gas per batch commit (5.23 ms "
        "average latency). Across 12 profiling windows (60 HTTP control requests), the server consumed 132.18 MB average "
        "RSS memory (0.407% of host RAM) with 4.49 ms mean HTTP latency (5.99 ms P95) and 3.75 ms WebSocket broadcast "
        "latency. All 6/6 RBAC test scenarios passed, off-chain database tampering was detected in 3.57 ms, and automated "
        "smoke-triggered outlet shutoff completed in 5.66 ms.",
    )
    p_ekw = doc.add_paragraph()
    p_ekw.paragraph_format.space_before = Pt(4)
    p_ekw.paragraph_format.space_after = Pt(12)
    rekw1 = p_ekw.add_run("Keywords: ")
    _set_run_font(rekw1, size_pt=11, bold=True, color=NAVY)
    rekw2 = p_ekw.add_run(
        "Digital Twin, Smart Home, Hybrid Blockchain, Mixed Reality, MediaPipe Hands, "
        "Role-Based Access Control (RBAC), SHA-256 Data Integrity."
    )
    _set_run_font(rekw2, size_pt=11, italic=True, color=SLATE)

    # Compact TOC / Lists Page
    doc.add_page_break()
    add_h2(doc, "İÇİNDEKİLER ÖZETİ")
    toc_rows = [
        ["1. Özet ve Abstract", "Problem tanımı, önerilen yöntem özeti ve temel sayısal bulgular"],
        ["2. Giriş", "Dijital dönüşüm, 30 doğrulanmış makalenin tematik özeti, karşılaştırma tabloları ve baz makale eleştirisi"],
        ["3. Önerilen Yöntem", "3 katmanlı mimari, 3B tablet/mobil/MR/ses tasarımı, SQLite, SmartBuildingTwin.sol, denklemler ve algoritmalar"],
        ["4. Uygulama Sonuçları", "Gerçek Hardhat gas ölçümü, 12 örneklemli bellek/gecikme profili, RBAC 6/6 matrisi, tamper ve duman testleri"],
        ["5. Sonuçlar", "Kazanımların sentezi, sistemin kısıtları ve gelecek araştırma yol haritası"],
        ["6. Kaynaklar", "Metin içinde tümü kullanılan 30 adet doğrulanmış IEEE akademik kaynak"],
    ]
    add_academic_table(doc, "İçindekiler Yapısı ve Bölüm Kapsamları", ["Bölüm", "Kapsam"], toc_rows, [4.6, 11.4], font_size=9.2)

    add_h2(doc, "ŞEKİL LİSTESİ")
    fig_list = [
        ["Şekil 1", "Önerilen üç katmanlı hibrit akıllı ev dijital ikiz sistem mimarisi"],
        ["Şekil 2", "Hibrit off-chain/on-chain batch mühürleme ve tamper tespiti sekans diyagramı"],
        ["Şekil 3", "Temassız Kamera MR (MediaPipe Hands) hattı ve yanlış tetikleme önleyici durum makinesi"],
        ["Şekil 4", "Blokzincir gas maliyeti karşılaştırması ve tasarruf oranı grafiği"],
        ["Şekil 5", "12 örneklemli sistem bellek kararlılığı (RSS/Heap) ve HTTP/WebSocket gecikme profili"],
        ["Şekil 6", "Sistem işlemlerinin ortalama uçtan uca tepki gecikmeleri (ms)"],
        ["Şekil 7", "SmartBuildingTwin.sol ve REST API RBAC erişim doğrulama matrisi (6/6 E2E)"],
        ["Şekil 8", "Giriş duvar tableti 3B mimari maket arayüzü — Gündüz/Gece modu (yerleşim çerçevesi)"],
        ["Şekil 9", "Duyarlı mobil tarayıcı görünümü ve yataktan/uzaktan eşzamanlı kontrol (yerleşim çerçevesi)"],
        ["Şekil 10", "Kamera MR el hareketi arayüzü ve Blokzincir TAMPERED uyarı ekranı (yerleşim çerçevesi)"],
    ]
    add_academic_table(doc, "Makalede Yer Alan Şekiller", ["No", "Şekil Başlığı"], fig_list, [2.1, 13.9], font_size=9.0)

    add_h2(doc, "TABLO LİSTESİ")
    tbl_list = [
        ["Tablo 1", "Dijital ikiz ve akıllı bina IoT altyapısı çalışmalarının karşılaştırılması ([1]–[11])"],
        ["Tablo 2", "Blokzincir, depolama stratejisi ve erişim kontrolü çalışmalarının karşılaştırılması ([1], [12]–[22])"],
        ["Tablo 3", "Görselleştirme, MR/WebXR ve kullanıcı etkileşimi çalışmalarının karşılaştırılması ([1], [23]–[29])"],
        ["Tablo 4", "Hidayat vd. (2024) [1] ile önerilen sistemin boyut bazlı mimari karşılaştırması"],
        ["Tablo 5", "2+1 akıllı ev oda, cihaz, güç ve minimum RBAC rol konfigürasyonu (houseConfig.json)"],
        ["Tablo 6", "REST API (10 endpoint) ve WebSocket (5 olay) iletişim sözleşmesi"],
        ["Tablo 7", "Türkçe sesli komut (Web Speech API) eşleştirme tablosu"],
        ["Tablo 8", "Off-chain node:sqlite (WAL modu) veritabanı tablo ve alan şeması"],
        ["Tablo 9", "SmartBuildingTwin.sol akıllı kontrat fonksiyonları, RBAC kısıtları ve olayları"],
        ["Tablo 10", "Deney ortamı donanım ve yazılım özelliklerinin karşılaştırması"],
        ["Tablo 11", "1, 20, 50 ve 100 sensör kaydı için gas maliyeti ve tasarruf karşılaştırması"],
        ["Tablo 12", "5 turluk canlı on-chain batch mühürleme ölçümleri"],
        ["Tablo 13", "12 örneklemli gerçek kaynak tüketimi ve gecikme tablosu (Hidayat vd. Tablo II paraleli)"],
        ["Tablo 14", "VMware ESXi altyapısı ile önerilen hafif Node.js mimarisinin kaynak/gecikme kıyası"],
        ["Tablo 15", "6 senaryolu RBAC güvenlik testi doğrulama sonuçları"],
        ["Tablo 16", "Off-chain veri manipülasyonu (tamper), geri yükleme ve duman güvenliği test kanıtları"],
    ]
    add_academic_table(doc, "Makalede Yer Alan Tablolar", ["No", "Tablo Başlığı"], tbl_list, [2.1, 13.9], font_size=8.8)


def build_section_2_intro(doc):
    add_h1(doc, "2. GİRİŞ", page_break=True)

    # 2.1
    add_h2(doc, "2.1 Akıllı Bina ve Akıllı Evlerde Dijital Dönüşümün Gerekliliği")
    add_body(
        doc,
        "Küresel kentleşme hızı, artan enerji tüketimi ve bina içi güvenlik beklentilerinin yükselmesi; geleneksel "
        "bina yönetim sistemlerinin (BMS) sensör ağları, gerçek zamanlı veri analitiği ve etkileşimli arayüzlerle "
        "dönüştürülmesini zorunlu kılmıştır [1], [4]. Akıllı bina pazarı 2020 yılında yaklaşık 105,8 milyar ABD doları "
        "düzeyine ulaşmış ve %17,4 yıllık bileşik büyüme hızıyla 2025 yılında 240,7 milyar ABD dolarına ulaşması "
        "öngörülmüştür [1]. Bu büyümenin temel itici güçleri arasında enerji tüketiminin azaltılması, işletme ve bakım "
        "maliyetlerinin düşürülmesi, acil durumlara (yangın, duman, gaz kaçağı, yetkisiz giriş) hızlı müdahale edilmesi "
        "ve bina sakinlerinin günlük konforunun iyileştirilmesi yer almaktadır [4], [5].",
    )
    add_body(
        doc,
        "Verma vd. (2019) [4] tarafından sunulan kapsamlı incelemede akıllı binalardaki algılama, kontrol ve IoT "
        "altyapıları katmanlı olarak analiz edilmiş; cihaz heterojenliği, iletişim protokolü uyumsuzluğu, enerji "
        "verimliliği ve uç nokta veri güvenliğinin en kritik mühendislik sorunları olduğu vurgulanmıştır. Benzer biçimde "
        "Jia vd. (2019) [5], akıllı binalarda IoT benimsenmesinin yalnızca sensör yerleştirmekle sınırlı olmadığını, "
        "toplanan verilerin otomatik karar destek ve optimizasyon kurallarına dönüştürülmesi gerektiğini göstermiştir. "
        "Enerji optimizasyonu odağında Shah vd. (2019) [7], IoT tabanlı akıllı binalarda aydınlatma, ısıtma-soğutma "
        "(HVAC) ve akıllı priz yüklerinin kural tabanlı ve tahminsel algoritmalarla yönetilmesinin günlük elektrik "
        "israfını belirgin biçimde azaltabildiğini ortaya koymuştur.",
    )
    add_body(
        doc,
        "Bununla birlikte teknik olarak gelişmiş bir akıllı ev mimarisinin gerçek yaşamda başarılı olabilmesi, kullanıcı "
        "kabulü ve ergonomi boyutlarına doğrudan bağlıdır. Marikyan vd. (2019) [6], akıllı ev literatürünü kullanıcı "
        "perspektifinden inceledikleri sistematik derlemede; yüksek donanım maliyeti, karmaşık kurulum süreçleri, veri "
        "gizliliği endişeleri ve doğal olmayan kontrol arayüzlerinin kullanıcı benimsemesini engelleyen başlıca bariyerler "
        "olduğunu tespit etmiştir. Stolojescu-Crisan vd. (2021) [8] ise düşük maliyetli ve modüler bir IoT ev otomasyon "
        "prototipi geliştirerek aydınlatma ve ev aletlerinin uzaktan yönetimini başarmış, ancak sundukları klasik iki "
        "boyutlu (2B) panel yaklaşımı hem mekansal farkındalıktan yoksun kalmış hem de blokzincir tabanlı değiştirilemez "
        "bir denetim izi içermemiştir. Dolayısıyla günümüz dijital dönüşüm çalışmalarının yalnızca sensör verisi "
        "toplamakla yetinmeyip; güvenli, düşük maliyetli, mekansal olarak anlaşılır ve her yaştan ev sakininin doğal "
        "biçimde kullanabileceği bütünleşik çözümlere odaklanması gerekmektedir.",
    )

    # 2.2
    add_h2(doc, "2.2 Dijital İkiz (Digital Twin) Kavramı ve Yapılı Çevre Olgunluk Çerçeveleri")
    add_body(
        doc,
        "Dijital İkiz (Digital Twin), fiziksel bir varlığın, sürecin veya yaşam alanının sensörlerden gelen gerçek zamanlı "
        "verilerle sürekli güncellenen, çift yönlü etkileşime izin veren dinamik sanal temsilidir [1], [2]. Tao vd. (2019) "
        "[2] tarafından önerilen beş boyutlu referans model; fiziksel varlık, sanal model, servisler, veri ve bağlantı "
        "bileşenlerini tanımlayarak Dijital İkiz sistemlerinin yalnızca üç boyutlu bir görselleştirmeden ibaret "
        "olmadığını, aynı zamanda analiz, durum izleme ve aktüatör geri beslemesi üretmesi gerektiğini ortaya koymuştur. "
        "Bu çalışmada tasarlanan akıllı ev sisteminde fiziksel/simüle edilmiş oda ve sensör katmanı sanal Three.js "
        "mimari maketi ile WebSocket üzerinden çift yönlü senkronize edilerek Tao vd. [2] çerçevesinin temel "
        "prensiplerini konut ölçeğinde karşılamaktadır.",
    )
    add_body(
        doc,
        "Yapılı çevre ve inşaat sektöründe Dijital İkiz olgunluğunun Yapı Bilgi Modellemesi (BIM) ile başlayıp semantik "
        "ve canlı sensör beslemeli sistemlere doğru evrildiği görülmektedir. Boje vd. (2020) [3], statik BIM dosyalarının "
        "gerçek zamanlı işletim aşamasında yetersiz kaldığını vurgulayarak semantik bir İnşaat Dijital İkizi "
        "yol haritası çizmiş ve nesne-cihaz-sensör ilişkilerinin makine okunur ortak veri şemalarıyla tanımlanmasını "
        "önermiştir. Bu öneriyi somutlaştıran güncel bir çalışmada Ramonell vd. (2023) [9], yapılı varlıklara ait "
        "heterojen telemetri akışlarını bilgi grafiği (knowledge graph) tabanlı bir entegrasyon sistemi altında "
        "birleştirmişlerdir. AlSaggaf ve Jrade (2023) [10] ise BIM ve Coğrafi Bilgi Sistemleri (GIS) bileşenlerini "
        "bütünleştirerek şantiye ve yapı yerleşim planlamasında görsel karar desteğini güçlendirmiş, fakat yapının "
        "işletim aşamasındaki anlık IoT güvenliği konusunu kapsam dışı bırakmıştır.",
    )
    add_body(
        doc,
        "Dijital İkizlerin akıllı bina güvenliği ve dağıtık defter teknolojileriyle ilk kez kapsamlı biçimde "
        "kesiştiği çalışmalardan biri Siountri vd. (2020) [11] tarafından bir müze binası üzerinde gerçekleştirilen "
        "BMS mimarisidir. Yazarlar BIM, IoT ve Blokzincir teknolojilerinin birlikte çalışabilirlik (interoperability) "
        "gereksinimlerini tanımlamış ve özellikle hassas çevresel/güvenlik verilerinin manipülasyona karşı korunmasının "
        "önemini göstermişlerdir. Buna karşın Siountri vd. [11] çalışması büyük ölçüde kavramsal mimari düzeyde "
        "kalmış, gerçek zamanlı gas maliyeti analizi veya son kullanıcıya yönelik temassız 3B kontrol arayüzü "
        "geliştirmemiştir. Bizim çalışmamızda tüm oda geometrisi, cihaz tipleri, güç değerleri, sensör eşikleri ve "
        "etkileşim kuralları tekil doğruluk kaynağı olarak shared/houseConfig.json semantik şemasında tanımlanarak "
        "hem 3B görselleştirme hem IoT backend hem de akıllı kontrat RBAC kuralları aynı model üzerinden beslenmektedir.",
    )

    # 2.3
    add_h2(doc, "2.3 Blokzincir, Hibrit (Off-Chain/On-Chain) Depolama ve Erişim Kontrolü Yaklaşımları")
    add_body(
        doc,
        "Geleneksel akıllı ev ve akıllı bina mimarilerinde sensör verileri ile cihaz komut kayıtları çoğunlukla merkezi "
        "bulut sunucularında veya tekil yerel veritabanlarında saklanmaktadır. Merkezi yapı, tek hata noktası "
        "(single point of failure), yetkisiz yönetici müdahalesi, kayıtların geriye dönük silinmesi veya değiştirilmesi "
        "gibi ciddi güvenlik riskleri taşır [12], [14]. Blokzincir teknolojisi, değiştirilemez (immutable) ve dağıtık "
        "yapısı sayesinde çok aktörlü ortamlarda veri bütünlüğü ve güvenilir denetim izi oluşturmak için güçlü bir "
        "alternatif sunmaktadır [13], [17].",
    )
    add_body(
        doc,
        "Erken dönem temel çalışmalardan Novo (2018) [12], işlem gücü ve bellek açısından kısıtlı IoT cihazlarının "
        "doğrudan blokzincir düğümü çalıştırmasının pratik olmadığını kanıtlamış ve sensörlerle akıllı kontrat "
        "arasında aracı rol üstlenen bir yönetim merkezi (management hub) mimarisi önermiştir. Bu mimari yaklaşım, "
        "projemizdeki backend/src/blockchainBridge.js köprüsünün doğrudan bilimsel temelini oluşturur. Erişim kontrolü "
        "alanında Zhang vd. (2019) [13], IoT ortamları için akıllı kontrat tabanlı dinamik erişim kontrolü çerçevesi "
        "geliştirmiş; yetki ihlallerinin ve anormal isteklerin zincir üzerinde tespit edilebildiğini göstermiştir. "
        "Ancak Zhang vd. [13] modelinde her nesne çifti için ayrı kontratlar tanımlanması, tek konut ölçeğinde yüksek "
        "dağıtım ve işlem maliyeti yaratmaktadır.",
    )
    add_body(
        doc,
        "Bina yönetimi bağlamında Xu vd. (2019) [14], merkeziyetsiz bir akıllı bina yönetim uygulaması önererek "
        "kayıtların değiştirilemezliğini ortaya koymuş; Van Cutsem vd. (2020) [15] ise birden fazla akıllı binadan "
        "oluşan topluluklarda blokzincir destekli işbirlikçi enerji yönetimi ve tüketim doğrulama modeli geliştirmiştir. "
        "Ağ güvenliği odaklı DistBlockBuilding çalışmasında Rahman vd. (2020) [16], Yazılım Tanımlı Ağlar (SDN) ile "
        "blokzinciri birleştirerek akıllı bina ağ trafiğini saldırılara karşı korumuşlardır. Saeed vd. (2022) [17] ise "
        "akıllı binalarda cihazlar ve kullanıcılar arası güven yönetimi için blokzincir tabanlı bir doğrulama "
        "mekanizması sunmuştur. Ne var ki [14]–[17] grubundaki çalışmalar ağ, güven veya topluluk enerji katmanına "
        "odaklanmakta; konut içi son kullanıcının gerçek zamanlı olarak etkileşeceği 3B dijital ikiz arayüzlerini "
        "kapsamamaktadır.",
    )
    add_body(
        doc,
        "Yakın tarihli sistematik derlemesinde Sadri vd. (2023) [18], yapılı çevrede Dijital İkiz ve Blokzincir "
        "entegrasyonunu ele alan 86 makaleyi incelemiş ve yüksek frekanslı IoT verilerinin doğrudan blokzincire "
        "yazılmasının yarattığı ölçeklenebilirlik, gas maliyeti ve gerçek zamanlı senkronizasyon darboğazlarının "
        "literatürdeki en kritik açık araştırma sorunları olduğunu belirlemiştir. Bu darboğaza doğrudan yanıt veren "
        "Liu vd. (2023) [19], akıllı ev ortamları için yoğun uygulama verisini zincir dışında (off-chain) saklayıp "
        "yalnızca hafif kriptografik doğrulama ve denetim özetlerini zincir üzerinde (on-chain) tutan konsorsiyum "
        "blokzincir mimarisi önermiş ve defter şişmesini dramatik biçimde azaltmıştır. Özel ağ seçeneklerini inceleyen "
        "Prayudi vd. (2023) [20], açık kaynaklı bir IoT platformuna Hyperledger Besu tabanlı özel blokzincir eklentisi "
        "entegre ederek kurumsal güvenliği artırmış, ancak çok düğümlü Besu kurulumunun tek bir konut ölçeğinde "
        "operasyonel karmaşıklık oluşturduğu görülmüştür.",
    )
    add_body(
        doc,
        "En güncel çalışmalardan Gono vd. (2024) [21], akıllı ev IoT cihazları (aydınlatma, kilit, güvenlik sistemleri) "
        "üzerinde blokzincir destekli erişim kontrolü yaklaşımlarını incelemiş; kullanıcı imzalı ve sunucu imzalı işlem "
        "modellerinin gecikme ve güvenlik dengesini karşılaştırmıştır. Bu bulgu, çalışmamızda sıradan aydınlatma ve "
        "klima değişikliklerinin hızlı off-chain akışta kalıp yalnızca entrance_lock gibi kritik aktüatörler ve "
        "20 kayıtlık paket özetlerinin on-chain mühürlenmesi kararımızı doğrudan doğrulamaktadır. Son olarak "
        "Sadri (2025) [22], çok aşamalı ampirik bir çalışma ile yapay zeka destekli Dijital İkiz ve Blokzincir "
        "entegrasyonunun bina yönetimindeki veri güvenilirliğini artırdığını göstermiş ve gelecekte tahminsel enerji "
        "optimizasyonu ile anomali tespitinin bu katmanlara eklenmesinin önemini vurgulamıştır.",
    )

    # 2.4
    add_h2(doc, "2.4 Karma Gerçeklik (MR/WebXR), Web 3B, Temassız El Hareketi ve Sesli Kontrol")
    add_body(
        doc,
        "Sayısal sensör tabloları ve geleneksel 2B anahtar listeleri, kullanıcının hangi cihazın hangi odada ve fiziksel "
        "olarak nerede bulunduğunu zihinsel olarak eşleştirmesini gerektirir. Bu bilişsel yükü azaltmak amacıyla "
        "son yıllarda Karma Gerçeklik (MR), WebXR ve üç boyutlu web görselleştirme teknolojileri akıllı bina kontrolüne "
        "entegre edilmektedir [1], [26], [27]. Arissabarno vd. (2023) [23], MR tabanlı akıllı laboratuvar kontrol "
        "sisteminde kullanıcı etkileşimlerinin blokzincir ağına kaydedilmesini sağlayarak denetlenebilir sürükleyici "
        "kontrolün ön fizibilitesini göstermiştir. Benzer biçimde Achmad vd. (2023) [24], Magic Leap MR başlığı "
        "üzerinden IoT cihazlarının gerçek zamanlı olarak yönetilebildiğini ortaya koymuştur. Ancak hem [23] hem [24] "
        "hem de baz makale [1], yüksek maliyetli ve tekil kullanıcıya bağlı başlık donanımlarına bağımlı kalmaktadır.",
    )
    add_body(
        doc,
        "Çok kipli (multimodal) etkileşim konusunda Toreh vd. (2023) [25], MR ile bütünleşik IoT cihazlarının yerel "
        "dilde ses tanıma kullanılarak kontrol edilmesini gerçekleştirmiş ve doğal dil komutlarının ellerin meşgul olduğu "
        "durumlarda etkileşim hızını belirgin biçimde artırdığını kanıtlamıştır. Donanım bağımlılığını ortadan kaldırmak "
        "üzere Hanfati vd. (2022) [26], özel başlık veya uygulama mağazası kurulumu gerektirmeyen tarayıcı tabanlı "
        "WebXR mimarisini geliştirerek çapraz platform erişilebilirliğini göstermiştir. Web tabanlı 3B yapı "
        "görselleştirmesinin güncel örneklerinden Varlık ve Dursun (2024) [27], bütünleşik BIM/GIS modellerinin "
        "WebGL destekli tarayıcı istemcilerinde yüksek etkileşim kalitesiyle sunulabileceğini doğrulamışlardır. "
        "Bu bulgular, çalışmamızda React 18 ve Three.js tabanlı mimari maketin hem girişteki duvar tabletinde hem de "
        "evin herhangi bir odasındaki (örneğin yataktan ışıkları veya klimayı kapatmak isteyen) telefon tarayıcısında "
        "eşzamanlı çalıştırılması yaklaşımını güçlü biçimde desteklemektedir.",
    )
    add_body(
        doc,
        "Temassız kontrol boyutunda ise kullanıcı deneyimi gerçek hayat senaryolarından kopuk kurgulanmamalıdır. "
        "Evin girişinde eller poşetle doluyken el hareketi yapmak pratik değildir; buna karşılık mutfakta yemek yaparken "
        "veya eller ıslak/kirliyken tablet ekranına dokunmamak için kamera tabanlı temassız el hareketi son derece "
        "işlevseldir. Bu noktada Zhang vd. (2020) [28] tarafından geliştirilen MediaPipe Hands modeli, standart RGB "
        "kameradan cihaz üzerinde gerçek zamanlı olarak 21 eklem noktalı el iskeleti takibi yapabilmektedir. "
        "Alabdullah vd. (2023) [29] ise akıllı ev otomasyonunda işaretçisiz (markerless) kamera görüntülerinden "
        "el hareketi tanıma yöntemiyle özel eldiven veya pahalı gözlük gerektirmeden temassız cihaz kontrolünün "
        "yüksek doğrulukla sağlanabileceğini kanıtlamıştır. Projemiz bu iki yaklaşımı birleştirerek eller ıslak/kirliyken "
        "MediaPipe Hands tabanlı kamera MR katmanını, eller poşetle doluyken ise Toreh vd. [25] ilhamlı Türkçe Web Speech "
        "API sesli komut katmanını tek arayüzde sunmaktadır.",
    )

    # 2.5
    add_h2(doc, "2.5 Sanallaştırma Maliyeti ve Hafif Sunucu Mimarileri")
    add_body(
        doc,
        "Akıllı ev sistemlerinin ev içi sürekli (7/24) çalışma gereksinimi, sunucu katmanının bellek ve işlemci "
        "verimliliğini kritik hale getirir. Baz makale [1], açık kaynaklı IoT platformunu çalıştırmak için VMware ESXi "
        "sanallaştırma altyapısı üzerinde 5 sanal CPU ve 6 GB RAM tahsis edilmiş bir sanal makine kullanmıştır. "
        "Vojnak vd. (2019) [30], hipervizör tabanlı sanallaştırma katmanlarının (VMware ve VirtualBox) doğrudan işletim "
        "sistemi üzerinde çalışan hafif servislere kıyasla CPU zamanlama, bellek yönetimi ve disk G/Ç işlemlerinde "
        "ölçülebilir ek yük (overhead) ürettiğini nicel olarak ortaya koymuştur. Bu çalışmada VMware ESXi yerine "
        "Node.js çalışma zamanı üzerinde Express REST, WebSocket ve yerleşik node:sqlite (WAL modu) tekil hafif süreç "
        "olarak çalıştırılmış; böylece tek bir dizüstü bilgisayar, mini PC veya Raspberry Pi sınıfı cihazda dahi "
        "yüksek performanslı dijital ikiz yönetimi mümkün hale getirilmiştir.",
    )

    # 2.6 Systematic Comparison Tables
    add_h2(doc, "2.6 Mevcut Çalışmaların Sistematik Karşılaştırılması")
    add_body(
        doc,
        "İncelenen 30 akademik çalışma üç ana eksende (Dijital İkiz ve IoT Altyapısı, Blokzincir ve Erişim Kontrolü, "
        "Görselleştirme ve Kullanıcı Etkileşimi) sınıflandırılarak Tablo 1, Tablo 2 ve Tablo 3'te karşılaştırılmıştır.",
    )

    t1_rows = [
        ["Hidayat vd. (2024) [1]", "Akıllı Bina DT", "VMware ESXi + IoT", "Var (Sweet Home 3D)", "Pahalı gözlük, ağır VM, ham zincir yazımı"],
        ["Tao vd. (2019) [2]", "Endüstriyel DT", "Beş boyutlu model", "Kavramsal", "Konut güvenliği ve web arayüzü yok"],
        ["Boje vd. (2020) [3]", "İnşaat DT", "Semantik BIM katmanı", "Kavramsal", "Blokzincir ve canlı uygulama yok"],
        ["Verma vd. (2019) [4]", "Akıllı Bina IoT", "Algılama/kontrol derlemesi", "Yok", "3B model ve blokzincir bütünlüğü yok"],
        ["Jia vd. (2019) [5]", "Akıllı Bina IoT", "Etkinleştirici teknolojiler", "Yok", "Uygulamalı güvenlik katmanı yok"],
        ["Marikyan vd. (2019) [6]", "Akıllı Ev (Kullanıcı)", "Sistematik derleme", "Yok", "Teknik mimari ve performans ölçümü yok"],
        ["Shah vd. (2019) [7]", "Enerji Optimizasyonu", "Kural/tahmin analizi", "Yok", "Etkileşimli 3B ve veri bütünlüğü yok"],
        ["Stolojescu-Crisan vd. [8]", "Akıllı Ev Otomasyonu", "Merkezi IoT ağ geçidi", "Yok (2B panel)", "3B DT ve değişmez denetim izi yok"],
        ["Ramonell vd. (2023) [9]", "Yapı DT Verisi", "Bilgi grafiği entegrasyonu", "Veri katmanı", "Blokzincir ve son kullanıcı kontrolü yok"],
        ["AlSaggaf & Jrade [10]", "BIM/GIS Planlama", "Yerleşim karar desteği", "BIM/GIS", "İşletim dönemi canlı IoT/güvenlik yok"],
        ["Siountri vd. (2020) [11]", "Müze BMS", "BIM + IoT + Blokzincir", "BIM düzeyinde", "Gerçek zamanlı gas/MR arayüzü yok"],
    ]
    add_academic_table(
        doc,
        "Tablo 1. Dijital İkiz ve Akıllı Bina IoT Altyapısı Çalışmalarının Karşılaştırılması ([1]–[11])",
        ["Çalışma", "Odak / Alan", "Altyapı Yaklaşımı", "3B / Model", "Temel Kısıt"],
        t1_rows,
        [3.5, 2.7, 3.2, 2.5, 4.1],
        font_size=8.1,
    )

    t2_rows = [
        ["Hidayat vd. (2024) [1]", "Ethereum Sepolia", "Tamamı on-chain (string)", "Yok (RBAC yok)", "57.590 gas/tx; hex veri şifreli değil"],
        ["Novo (2018) [12]", "Özel IoT Hub", "Aracı erişim yönetimi", "Hub tabanlı", "3B dijital ikiz ve arayüz yok"],
        ["Zhang vd. (2019) [13]", "Ethereum", "Politika kontratları", "Çok kontratlı AC", "Ev ölçeğinde çoklu kontrat yükü"],
        ["Xu vd. (2019) [14]", "Dağıtık BMS", "Doğrudan kayıt", "Sınırlı", "Batch hash optimizasyonu ve MR yok"],
        ["Van Cutsem vd. (2020) [15]", "Topluluk Enerjisi", "İşbirlikçi defter", "Topluluk bazlı", "Ev içi anlık aktüatör kontrolü yok"],
        ["Rahman vd. (2020) [16]", "SDN-IoT + BC", "Ağ katmanı doğrulama", "Ağ politikası", "Kullanıcı dostu 3B/MR arayüzü yok"],
        ["Saeed vd. (2022) [17]", "Akıllı Bina BC", "Güven kayıtları", "Güven puanı", "Sınırlı deneysel gas/gecikme verisi"],
        ["Sadri vd. (2023) [18]", "DT + BC Derleme", "86 makale analizi", "Literatür", "Çalışan prototip ve test verisi yok"],
        ["Liu vd. (2023) [19]", "Konsorsiyum BC", "Off-chain + on-chain özet", "Kimlik/denetim", "3B dijital ikiz ve el/ses kontrolü yok"],
        ["Prayudi vd. (2023) [20]", "Hyperledger Besu", "Özel zincir eklentisi", "Temel yetki", "Konut ölçeğinde ağır kurulum yükü"],
        ["Gono vd. (2024) [21]", "Akıllı Ev BC", "Kullanıcı/sunucu imzalı", "Erişim kontrolü", "3B görselleştirme ve MR yok"],
        ["Sadri (2025) [22]", "AI + DT + BC", "Ampirik BMS analizi", "Kurumsal", "Gözlüksüz temassız konut arayüzü yok"],
        ["Önerilen Sistem (2026)", "Hardhat EVM", "Hibrit SQLite + SHA-256", "Çift Katman RBAC", "Simüle sensör & yerel EVM (kısıt)"],
    ]
    add_academic_table(
        doc,
        "Tablo 2. Blokzincir, Depolama Stratejisi ve Erişim Kontrolü Çalışmalarının Karşılaştırılması ([1], [12]–[22])",
        ["Çalışma", "Blokzincir Platformu", "Veri Depolama Stratejisi", "Erişim Kontrolü", "Kısıt / Öne Çıkan Özellik"],
        t2_rows,
        [3.4, 2.7, 3.4, 2.6, 3.9],
        font_size=8.0,
    )

    t3_rows = [
        ["Hidayat vd. (2024) [1]", "HoloLens 2 + Unity/MRTK", "Evet (~$3.500 başlık)", "El hareketi (başlıkta)", "Tekil kullanıcı; ses/mobil yok"],
        ["Arissabarno vd. (2023) [23]", "MR Akıllı Laboratuvar", "Evet (MR başlığı)", "MR etkileşimi + BC", "Yüksek donanım maliyeti"],
        ["Achmad vd. (2023) [24]", "Magic Leap + IoT", "Evet (Magic Leap)", "Başlık el/bakış", "Tescilli donanım bağımlılığı"],
        ["Toreh vd. (2023) [25]", "MR + Ses Tanıma", "Evet (MR başlığı)", "Sesli komut (Endonezce)", "Tarayıcı/mobil erişim yok"],
        ["Hanfati vd. (2022) [26]", "WebXR Sağlık Modülü", "Hayır (Tarayıcı)", "Web 3B etkileşim", "IoT ve blokzincir barındırmaz"],
        ["Varlık & Dursun (2024) [27]", "WebGL BIM/GIS", "Hayır (Web istemci)", "3B navigasyon", "Konut otomasyonu/güvenlik yok"],
        ["Zhang vd. (2020) [28]", "MediaPipe Hands", "Hayır (RGB kamera)", "21 noktalı el iskeleti", "Sadece el takibi kütüphanesi"],
        ["Alabdullah vd. (2023) [29]", "Kamera El Hareketi", "Hayır (RGB kamera)", "İşaretçisiz el hareketi", "3B DT ve blokzincir yok"],
        ["Önerilen Sistem (2026)", "3B Tablet + Mobil Web", "Hayır (Gözlüksüz)", "Dokunma + El MR + Ses", "Çok kullanıcılı, sıfır ek donanım"],
    ]
    add_academic_table(
        doc,
        "Tablo 3. Görselleştirme, Karma Gerçeklik ve Kullanıcı Etkileşimi Çalışmalarının Karşılaştırılması ([1], [23]–[29])",
        ["Çalışma", "Görselleştirme / Arayüz", "Özel Başlık?", "Etkileşim Kipi", "Temel Kısıt / Üstünlük"],
        t3_rows,
        [3.4, 3.3, 2.5, 3.2, 3.6],
        font_size=8.1,
    )

    # 2.7 Critical analysis of baseline paper
    add_h2(doc, "2.7 Baz Çalışmanın (Hidayat vd., 2024 [1]) Eleştirel Analizi ve Özgün Katkılarımız")
    add_body(
        doc,
        "Temel alınan Hidayat vd. (2024) [1] çalışması, Dijital İkiz, Blokzincir ve Karma Gerçeklik bileşenlerini tek "
        "bir akıllı bina prototipinde birleştirmiş olması bakımından değerli bir öncü çalışmadır. Ancak makaledeki "
        "uygulama detayları ve deneysel çıktılar derinlemesine incelendiğinde dört somut mühendislik kısıtı "
        "tespit edilmiştir:",
    )
    add_bullet(
        doc,
        "1. Yüksek Donanım Bağımlılığı ve Günlük Ergonomi Sorunu: ",
        "Sistemin kullanıcı katmanı Microsoft HoloLens 2 (4 GB RAM, Windows Holographic OS) başlığına bağımlıdır. "
        "Ev ortamında birden fazla sakinin sürekli olarak ağır ve pahalı bir başlık takması pratik değildir; ayrıca "
        "cihaz aynı anda yalnızca tek bir kullanıcı tarafından giyilebilmektedir [6], [24], [26].",
    )
    add_bullet(
        doc,
        "2. Ağır Sanallaştırma Yükü (VMware ESXi): ",
        "IoT platformunun barındırıldığı VMware ESXi sanal makinesi 5 CPU ve 6 GB RAM ile yapılandırılmış; "
        "makalenin Tablo II çıktılarında ortalama 69,25 MHz CPU ve %61,83 bellek kullanımı (~3,71 GB aktif bellek) "
        "raporlanmıştır [1]. Hipervizör katmanı, konut ölçeğinde gereksiz kaynak tüketimi yaratmaktadır [30].",
    )
    add_bullet(
        doc,
        "3. Sürdürülemez Gas Maliyeti ve \"Şifreli Veri\" Yanılgısı: ",
        "Baz makalede her IoT sensör verisi ham string olarak Ethereum Sepolia kontratına yazılmış ve tek bir "
        "işlemde 57.590 gas tüketildiği (Şekil 7) raporlanmıştır [1]. Saniyede bir veya birkaç saniyede bir veri "
        "üreten çok sensörlü bir binada bu yaklaşım doğrusal ve sürdürülemez maliyet doğurur [18], [19]. Ayrıca "
        "makale, blokzincir işlem girdi verisindeki (input data) onaltılık (hexadecimal) ABI kodlamasını \"şifreli veri\" "
        "olarak nitelendirmiştir; oysa Ethereum üzerindeki calldata herkese açıktır ve UTF-8/ABI çözücüsüyle doğrudan "
        "okunabilir. Dolayısıyla şifreleme yerine gerçekçi çözüm, ham sensör verisini off-chain tutup zincire yalnızca "
        "tek yönlü kriptografik SHA-256 özet (hash) yazmaktır.",
    )
    add_bullet(
        doc,
        "4. RBAC ve Aktif Güvenlik Otomasyonu Eksikliği: ",
        "Baz çalışmanın uygulaması temel olarak 3B ortamda ışık durumunu göstermekte ve açıp kapatmaya odaklanmaktadır. "
        "Misafir veya ev sakinlerinin dış kapı kilidi gibi kritik aktüatörlere erişimini engelleyen akıllı kontrat "
        "tabanlı RBAC mekanizması [13], [21] ile duman/yangın anında otomatik priz kesme gibi aktif güvenlik kuralları "
        "bulunmamaktadır.",
    )

    t4_rows = [
        ["Kullanıcı Arayüzü", "Microsoft HoloLens 2 (Unity/MRTK)", "Duvar Tableti 3B Kiosk + Mobil Web (React/Three.js)"],
        ["Çoklu Kullanıcı", "Hayır (Tekil başlık)", "Evet (Tablet + telefonlar WebSocket ile eşzamanlı)"],
        ["Temassız & Sesli Mod", "Yalnızca başlık içi el hareketi", "Kamera MR (MediaPipe, ıslak el) + Türkçe Ses (dolu el)"],
        ["Sunucu Altyapısı", "VMware ESXi (5 CPU, 6 GB RAM, %61,83)", "Hafif Node.js + Express + WS + node:sqlite (132 MB)"],
        ["Blokzincir Depolama", "Ham string on-chain (57.590 gas/tx)", "Hibrit Off-Chain SQLite + On-Chain 32B SHA-256 Batch"],
        ["Veri Gizliliği Yorumu", "Hex calldata \"şifreli\" varsayılmış", "Ham veri zincire çıkmaz; yalnızca tek yönlü hash yazılır"],
        ["Erişim Kontrolü (RBAC)", "Yok", "Çift katmanlı: REST API + SmartBuildingTwin.sol (3 rol)"],
        ["Otomasyon & Güvenlik", "Pasif ışık göstergesi", "Duman > 300 ppm → CRITICAL alarm + oto. priz kesme"],
        ["Manipülasyon Kanıtı", "Uygulamalı tamper testi yok", "Canlı POST /api/demo/tamper + verifyBatchHash testi"],
    ]
    add_academic_table(
        doc,
        "Tablo 4. Hidayat vd. (2024) [1] ile Önerilen Sistemin Boyut Bazlı Mimari Karşılaştırması",
        ["Mimari Boyut", "Hidayat vd. (2024) [1] (Baz Sistem)", "Önerilen Hibrit Sistem (Bu Çalışma)"],
        t4_rows,
        [3.8, 5.8, 6.4],
        font_size=8.4,
    )

    add_callout(
        doc,
        "Çalışmanın Özgün Katkısı",
        "Bu makale, literatürde birbirinden kopuk ele alınan dört bileşeni (gözlüksüz 3B duvar tableti/mobil arayüz, "
        "ıslak el için kamera tabanlı MediaPipe MR ve dolu el için Türkçe sesli kontrol, VMware gerektirmeyen hafif "
        "Node.js/SQLite otomasyon motoru ve %97,54–%99,51 gas tasarruflu hibrit SHA-256 + RBAC akıllı kontratı) "
        "tek bir çalışan uçtan uca akıllı ev prototipinde birleştirir ve tüm iddialarını tekrarlanabilir gerçek "
        "deneysel ölçümlerle kanıtlar.",
    )
