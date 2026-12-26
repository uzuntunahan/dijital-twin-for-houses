from pathlib import Path
from .styles import (
    add_h1, add_h2, add_h3, add_body, add_bullet,
    add_equation, add_code_block, add_academic_table, add_figure,
)


def build_section_3_method(doc, house_config, fig_dir):
    add_h1(doc, "3. ÖNERİLEN YÖNTEM", page_break=True)

    # 3.1
    add_h2(doc, "3.1 Genel Sistem Mimarisi ve Tasarım İlkeleri")
    add_body(
        doc,
        "Önerilen akıllı ev dijital ikiz sistemi; baz makale [1] üzerindeki yüksek donanım maliyeti, sanallaştırma "
        "ek yükü, kontrolsüz gas tüketimi ve erişim güvenliği eksiklerini eşzamanlı olarak çözmek üzere üç gevşek "
        "bağlı (loosely coupled) katman şeklinde tasarlanmıştır. Mimarinin tamamı tek bir semantik konfigürasyon "
        "şemasına (shared/houseConfig.json) ve açık bir REST/WebSocket veri sözleşmesine (docs/DATA_CONTRACT.md) "
        "bağlanmıştır [3], [9]. Sistem tasarlanırken dört mühendislik ilkesi esas alınmıştır:",
    )
    add_bullet(doc, "Erişilebilirlik ve Çoklu Cihaz Uyumu: ", "Özel başlık gerektirmeden hem kapı girişindeki duvara mıknatısla asılı tablette hem de ev sakinlerinin cep telefonlarında tarayıcı üzerinden çalışabilme [6], [26].")
    add_bullet(doc, "Bağlama Duyarlı Çok Kipli Etkileşim: ", "Normal kullanımda dokunmatik 3B kontrol, eller ıslak/kirliyken kamera tabanlı temassız MR el hareketi [28], [29] ve eller poşetle doluyken Türkçe sesli komut [25].")
    add_bullet(doc, "Hafif ve Yerel Çalıştırılabilirlik: ", "VMware ESXi hipervizörü olmadan tek bir Node.js süreci üzerinde REST API, WebSocket sunucusu, yerleşik SQLite veritabanı ve gömülü Hardhat EVM çalıştırma [30].")
    add_bullet(doc, "Hibrit Veri Bütünlüğü ve Çift Katmanlı Güvenlik: ", "Yüksek frekanslı telemetriyi zincir dışında tutup yalnızca kanonik SHA-256 paket özetlerini ve kritik aktüatör olaylarını akıllı kontrata yazma [12], [19], [21].")

    add_figure(
        doc,
        Path(fig_dir) / "fig01_system_architecture.png",
        "Şekil 1. Önerilen üç katmanlı hibrit akıllı ev dijital ikiz sistem mimarisi",
        width_cm=15.9,
    )

    # 3.2
    add_h2(doc, "3.2 Tekil Doğruluk Kaynağı Ev Topolojisi ve İletişim Sözleşmesi")
    add_body(
        doc,
        "Bina/ev ölçeğinde önyüz 3B modelleme, arka uç sensör simülasyonu ve akıllı kontrat RBAC kuralları arasında "
        "tutarsızlık oluşmasını önlemek amacıyla tüm mekânsal ve işlevsel tanımlar shared/houseConfig.json dosyasında "
        "merkezi olarak tutulmuştur. Toplam 95 m² alanlı tek katlı 2+1 daire topolojisi dört oda (Salon, Mutfak, "
        "Yatak Odası ve Giriş/Antre) ile sekiz kontrol edilebilir akıllı cihazdan oluşmaktadır. Tablo 5, sistemde "
        "tanımlı tüm oda-cihaz eşleştirmelerini, nominal güç değerlerini ve asgari yetki rollerini göstermektedir.",
    )

    room_name_map = {r["id"]: r["name"] for r in house_config["rooms"]}
    dev_type_map = {"light": "Aydınlatma", "ac": "Klima", "plug": "Akıllı Priz", "door_lock": "Akıllı Kilit"}
    t5_rows = []
    for d in house_config["devices"]:
        t5_rows.append([
            d["id"],
            room_name_map.get(d["roomId"], d["roomId"]),
            d["name"],
            dev_type_map.get(d["type"], d["type"]),
            f"{d['powerWatts']} W",
            "Açık/Kilitli" if d["defaultState"] else "Kapalı",
            d["minRole"],
        ])
    add_academic_table(
        doc,
        "Tablo 5. 2+1 Akıllı Ev Oda, Cihaz, Nominal Güç ve Minimum RBAC Rol Konfigürasyonu",
        ["Cihaz ID", "Oda", "Cihaz Adı", "Tür", "Güç", "Varsayılan", "Min. Rol"],
        t5_rows,
        [2.6, 2.2, 3.2, 2.0, 1.4, 2.4, 2.2],
        font_size=8.2,
    )

    add_body(
        doc,
        "İstemci (duvar tableti ve mobil tarayıcı) ile Node.js arka uç sunucusu arasındaki tüm veri alışverişi "
        "http://localhost:3001 (REST) ve ws://localhost:3001 (WebSocket) uç noktaları üzerinden gerçekleştirilir. "
        "Bu sayede yataktaki bir kullanıcının telefon tarayıcısından salon ışığını kapatması durumunda, değişiklik "
        "REST üzerinden doğrulanıp SQLite veritabanına yazıldığı anda WebSocket DEVICE_CHANGED olayı ile kapı "
        "girişindeki duvar tabletinde bulunan 3B makete milisaniyeler içinde yansıtılır. Tablo 6, uygulanan "
        "10 REST uç noktasını ve 5 WebSocket olay tipini özetlemektedir.",
    )

    t6_rows = [
        ["REST GET", "/api/state", "Odalar, cihazlar, aktif alarmlar ve son blokzincir özetini döner"],
        ["REST POST", "/api/devices/:id/control", "RBAC doğrulamalı cihaz açma/kapama ve değer ayarı"],
        ["REST POST", "/api/scenes/execute", "MR el hareketi ve Türkçe sesli sahne komutlarını çalıştırır"],
        ["REST GET", "/api/blockchain/logs", "Mühürlenmiş batch kayıtlarını ve kritik komut geçmişini döner"],
        ["REST POST", "/api/blockchain/commit-batch", "Mühürlenmemiş sensör kayıtlarını SHA-256 ile zincire yazar"],
        ["REST POST", "/api/blockchain/verify", "Off-chain SHA-256 ile on-chain mührü karşılaştırır"],
        ["REST POST", "/api/demo/tamper", "Test amaçlı SQLite kaydını değiştirerek saldırı simüle eder"],
        ["REST POST", "/api/demo/restore", "Manipüle edilen veriyi ve demo alarmları geri yükler"],
        ["REST POST", "/api/demo/smoke", "Mutfakta >300 ppm duman anomalisi ve oto. kesmeyi tetikler"],
        ["REST GET", "/api/metrics", "RSS/Heap bellek, komut gecikmesi ve gas tasarrufunu döner"],
        ["WS Event", "STATE_SNAPSHOT", "Yeni bağlanan istemciye anlık tam sistem durumunu gönderir"],
        ["WS Event", "SENSOR_UPDATE", "2 sn aralıkla tüm odaların sensör değerlerini yayınlar"],
        ["WS Event", "DEVICE_CHANGED", "Herhangi bir istemciden/kuraldan gelen cihaz değişimini yayar"],
        ["WS Event", "ALERT_TRIGGERED", "Duman veya yüksek sıcaklık anomalilerini tüm panellere bildirir"],
        ["WS Event", "BLOCKCHAIN_COMMITTED", "Yeni mühür/kritik işlem txHash bilgisini anında paylaşır"],
    ]
    add_academic_table(
        doc,
        "Tablo 6. REST API (10 Endpoint) ve WebSocket (5 Olay) İletişim Sözleşmesi",
        ["Protokol", "Uç Nokta / Olay Tipi", "İşlev ve Veri Akışı"],
        t6_rows,
        [2.4, 5.2, 8.4],
        font_size=8.1,
    )

    # 3.3
    add_h2(doc, "3.3 Kullanıcı Etkileşim Katmanı: 3B Duvar Tableti, Mobil Erişim, Kamera MR ve Sesli Komut")
    add_h3(doc, "3.3.1 Mimari Maket 3B Görselleştirme ve Çoklu Cihaz Tasarımı")
    add_body(
        doc,
        "Kişi A tarafından geliştirilen önyüz modülü (frontend/), React 18, Vite 5, Three.js ve @react-three/fiber "
        "kütüphaneleri üzerinde inşa edilmiştir [27]. Jenerik karanlık neon paneller yerine Home Assistant "
        "ekosistemindeki mimari kağıt/maket estetiğinden (floor3d-card yaklaşımı) ve Apple Home duvar tableti "
        "karolarından esinlenen mat bir tasarım dili benimsenmiştir. Varsayılan Gündüz Modu (#ECEAE4 sıcak stüdyo "
        "zemini, mat duvarlar, koyu kesit üst şeritleri, meşe parke ve traverten zemin dokuları, ContactShadows) "
        "ile tek dokunuşla geçilebilen Mat Gece Modu desteklenmektedir. Her odanın içine mekansal algıyı güçlendiren "
        "çok parçalı mobilyalar (salonda L-koltuk, halı, TV ünitesi ve bitki; mutfakta evye, indüksiyon ocak ve "
        "ada tabureleri; yatak odasında karyola, yastık ve gardırop; girişte kapı kolu, akıllı kilit paneli ve duvara "
        "mıknatısla asılı tablet maketi) yerleştirilmiştir.",
    )
    add_body(
        doc,
        "Tıklanabilir 3B aydınlatma armatürleri aktif olduğunda gerçek noktasal ışık (pointLight) yayarak ilgili "
        "odayı ve mobilyaları sıcak tungsten tonla aydınlatır; klima üniteleri mavi durum şeridi ve hareketli hava "
        "akışı göstergesi üretir; duman eşiği aşıldığında ise oda zemini kırmızı alarm tonuna döner. Ayrıca CSS "
        "medya kuralları sayesinde aynı web uygulaması geniş ekranlarda (duvar tableti) sol gezinme raylı üç panelli "
        "kiosk düzeninde, akıllı telefonlarda (980 px altında) ise yataktan tek elle rahat kontrol sağlayan dikey "
        "dokunmatik düzende otomatik olarak yeniden şekillenir. Arka uç sunucusunun çevrimdışı olduğu durumlarda "
        "twinService.js çift modlu veri katmanı otomatik olarak tarayıcı içi demo simülatörüne (Web Crypto SHA-256 "
        "destekli) geçerek kesintisiz sunum imkânı sunar.",
    )

    add_h3(doc, "3.3.2 Temassız Kamera MR (MediaPipe Hands) ve El Hareketi Sınıflandırıcısı")
    add_body(
        doc,
        "Ellerin ıslak, yağlı veya hijyen açısından kirli olduğu senaryolarda tablet ekranına dokunmadan kontrol "
        "sağlayabilmek için CameraMROverlay.jsx bileşeni içinde MediaPipe Hands (21 eklem noktalı el iskeleti modeli) "
        "kullanılmıştır [28], [29]. Canlı kamera görüntüsü ayna simetrisiyle HTML5 Canvas üzerine çizilir, üzerine "
        "el iskeleti bağlantıları ve gerçek zamanlı toplam ev gücü/sıcaklık HUD kartları bindirilerek gözlük "
        "gerektirmeyen bir kamera tabanlı Karma Gerçeklik (MR) katmanı oluşturulur.",
    )

    add_figure(
        doc,
        Path(fig_dir) / "fig03_mediapipe_fsm.png",
        "Şekil 3. Temassız Kamera MR (MediaPipe Hands) hattı ve yanlış tetikleme önleyici durum makinesi",
        width_cm=15.9,
    )

    add_body(
        doc,
        "Her video karesinde çıkarılan 21 normalize eklem noktasının (Pᵢ = (xᵢ, yᵢ)) görüntü koordinatlarında "
        "parmak açıklığı ve başparmak uzaklığı aşağıdaki geometrik kurallarla belirlenir:",
    )
    add_equation(doc, "fₖ = 1  eğer  y(tipₖ) < y(pipₖ),   aksi hâlde 0    ∀ k ∈ {işaret(8,6), orta(12,10), yüzük(16,14), serçe(20,18)}", 1)
    add_equation(doc, "t = 1  eğer  |x₄ − x₉| > 1,15 · |x₃ − x₉|,   aksi hâlde 0    (başparmak açıklık ölçütü)", 2)
    add_equation(doc, "Nₚ = f_işaret + f_orta + f_yüzük + f_serçe   →   g ∈ {CLOSED_FIST, ONE, TWO, THREE, OPEN_PALM}", 3)

    add_body(
        doc,
        "El sallanması veya kameranın önünden anlık geçiş kaynaklı yanlış tetiklemeleri (false positive) engellemek "
        "amacıyla doğrudan tek kare kararı yerine iki zamanlayıcılı bir durum makinesi uygulanmıştır: Kullanıcının "
        "aynı el hareketini 800 ms boyunca sabit tutması gerekir (ilerleme çubuğu %0→%100). Hareket onaylanıp "
        "CAMERA_MR_GESTURE kaynağıyla gönderildikten sonra 2.000 ms soğuma kilidi (cooldown) devreye girer.",
    )

    alg1 = """ALGORİTMA 1: MediaPipe Hands Yanlış Tetikleme Önleyici Durum Makinesi (CameraMROverlay.jsx)
Girdi : landmarks[0..20], şimdiki_zaman (now)
Durum : holdState = { gesture: null, startTime: 0, cooldownUntil: 0 }
Sabit : HOLD_MS = 800,  COOLDOWN_MS = 2000

1. g ← classifyHandGesture(landmarks)          // Denklem (1)-(3)
2. EĞER g = null VEYA now < holdState.cooldownUntil İSE:
3.     holdState.gesture ← null;  holdState.startTime ← 0;  ilerleme ← %0
4.     DÖN
5. EĞER holdState.gesture = g İSE:
6.     geçen ← now − holdState.startTime
7.     ilerleme ← min(100, round((geçen / HOLD_MS) * 100))
8.     EĞER geçen ≥ HOLD_MS İSE:
9.         holdState.cooldownUntil ← now + COOLDOWN_MS
10.        holdState.gesture ← null;  ilerleme ← %0
11.        tetikle(g, source="CAMERA_MR_GESTURE")   // POST /api/scenes/execute veya /control
12. DEĞİLSE:
13.    holdState.gesture ← g;  holdState.startTime ← now;  ilerleme ← %10"""
    add_code_block(doc, "Algoritma 1. Kamera MR Sabit Tutma (Hold-to-Confirm) ve Soğuma Kilidi (Cooldown) Akışı", alg1)

    add_h3(doc, "3.3.3 Eller Doluyken Türkçe Sesli Komut Modülü (Web Speech API)")
    add_body(
        doc,
        "Eve poşetlerle girildiği durumlarda el hareketi yapmak ergonomik değildir. Bu nedenle Toreh vd. (2023) [25] "
        "çalışmasındaki çok kipli yaklaşımdan esinlenilerek, tarayıcının dahili Web Speech API motoru Türkçe (tr-TR) "
        "dil ayarında useVoiceControl.js kancası (hook) üzerinden entegre edilmiştir. Ek API ücreti veya bulut "
        "kurulumu gerektirmeyen bu modül, konuşma çıktısını toLocaleLowerCase('tr-TR') ile normalleştirip "
        "Tablo 7'deki 6 komut ifadesiyle eşleştirerek VOICE_CMD kaynağıyla arka uca iletir.",
    )

    t7_rows = []
    for vc in house_config["voiceCommands"]:
        target = vc.get("targetDeviceId", "Çoklu Oda / Sahne")
        effect = "Açık" if vc.get("state") is True else ("Kapalı" if vc.get("state") is False else vc["action"])
        t7_rows.append([f'"{vc["phrase"]}"', vc["action"], target, effect])
    add_academic_table(
        doc,
        "Tablo 7. Türkçe Sesli Komut (Web Speech API — tr-TR) Eşleştirme Tablosu",
        ["Sesli Komut İfadesi", "Tetiklenen Aksiyon", "Hedef", "Etki"],
        t7_rows,
        [4.2, 4.0, 4.2, 3.6],
        font_size=8.4,
    )

    # 3.4
    add_h2(doc, "3.4 Hafif IoT Simülatörü, Otomasyon Kural Motoru ve Off-Chain node:sqlite Depolama")
    add_body(
        doc,
        "Arka uç katmanı (backend/), VMware ESXi sanallaştırmasını ortadan kaldırarak tek bir Node.js v26 süreci "
        "içinde Express 4, ws (WebSocket), ethers.js v6 ve yerleşik node:sqlite (WAL — Write-Ahead Logging modu) "
        "kullanacak biçimde geliştirilmiştir [30]. IoT sensör simülatörü her 2 saniyede bir her oda için sıcaklık, "
        "nem, anlık güç tüketimi (W), hareket ve duman yoğunluğu (ppm) değerlerini üretir. Sıcaklık ve güç "
        "değişimi o odadaki aktif cihazların fiziksel durumuna duyarlıdır:",
    )
    add_equation(doc, "P_oda(t) = Σ_{d ∈ D_oda, state(d)=1} P_nom(d)  +  ε_p(t),      ε_p(t) ~ U(−5 W, +5 W)", 4)
    add_equation(doc, "T_oda(t + Δt) = clip(T_oda(t) + ΔT_klima + ε_T(t),  18,5 °C,  34,0 °C)", 5)

    add_body(
        doc,
        "Burada ΔT_klima değeri odada klima açıkken soğutma yönünde negatif (−0,15 °C/tick), kapalıyken ortam "
        "ısınması yönünde küçük pozitif (+0,04 °C/tick) eğilim uygular. Kural motoru (twinEngine.js) üretilen "
        "her okumayı gerçek zamanlı olarak üç aktif kurala tabi tutar: (i) duman yoğunluğu 300 ppm eşiğini aştığında "
        "CRITICAL alarm oluşturulur, yangın güvenliği için odadaki yüksek güçlü priz (kitchen_plug) otomatik olarak "
        "kapatılır ve olay blokzincire loglanır; (ii) sıcaklık ≥ 32 °C olduğunda yüksek sıcaklık uyarısı yayınlanır; "
        "(iii) uzun süre hareket algılanmayan odalarda enerji israfını önlemek için aydınlatmalar otomatik kapatılır [7].",
    )

    t8_rows = [
        ["devices", "id (PK), room_id, name, type, state, value, power_watts, min_role, updated_at", "8 akıllı ev cihazının güncel durumu ve RBAC eşiği"],
        ["sensor_readings", "id (PK), room_id, temperature, humidity, power_w, motion, smoke, recorded_at, batch_id, original_temperature", "Off-chain ham sensör zaman serisi ve tamper geri yükleme alanı"],
        ["batches", "batch_id (PK), record_count, sha256_hash, tx_hash, gas_used, created_at", "On-chain mühürlenen 20 kayıtlık paket özetleri"],
        ["critical_commands", "id (PK), device_id, action, role, actor, source, tx_hash, created_at", "Kapı kilidi ve acil güvenlik komutlarının denetim kaydı"],
        ["alerts", "alert_id (PK), room_id, severity, message, active, created_at", "Aktif ve geçmiş duman/sıcaklık anomali alarmları"],
    ]
    add_academic_table(
        doc,
        "Tablo 8. Off-Chain node:sqlite (WAL Modu) Veritabanı Tablo ve Alan Şeması",
        ["Tablo Adı", "Temel Alanlar (Sütunlar)", "Kullanım Amacı"],
        t8_rows,
        [3.1, 7.6, 5.3],
        font_size=8.1,
    )

    # 3.5
    add_h2(doc, "3.5 Hibrit Blokzincir Mimarisi, Kanonik SHA-256 Mühürleme ve Çift Katmanlı RBAC")
    add_body(
        doc,
        "Blokzincir katmanı [12], [19], [21], yüksek frekanslı ham sensör verilerinin Ethereum defterini şişirmesini "
        "önlemek ve her tekil değişiklikte dahi veri manipülasyonunu kesin biçimde yakalamak üzere hibrit mimaride "
        "kurulmuştur. Şekil 2'deki sekans diyagramı normal paket mühürleme (Faz A) ve manipülasyon tespiti (Faz B) "
        "akışlarını beş yaşam çizgisi üzerinde göstermektedir.",
    )

    add_figure(
        doc,
        Path(fig_dir) / "fig02_hybrid_sequence.png",
        "Şekil 2. Hibrit off-chain/on-chain batch mühürleme ve manipülasyon tespiti sekans diyagramı",
        width_cm=15.9,
    )

    add_body(
        doc,
        "Kriptografik özetlerin tekrarlanabilir (deterministic) olabilmesi için SQLite satırları önce sabit alan "
        "sıralaması ve sabit ondalık basamak hassasiyetiyle kanonik JSON dizisine dönüştürülür, ardından 32 baytlık "
        "SHA-256 özeti hesaplanarak SmartBuildingTwin.sol kontratına bytes32 olarak kaydedilir (Algoritma 2). "
        "Böylece sıcaklık alanında yapılacak 0,01 °C düzeyinde bir tahrifat bile tamamen farklı bir SHA-256 özeti "
        "üreterek verifyBatchHash çağrısında anında yakalanır.",
    )

    alg2 = """// backend/src/db.js — Kanonik Serileştirme ve SHA-256 Özet Hesabı
function canonicalizeReading(row) {
  return {
    id: Number(row.id),
    roomId: String(row.room_id),
    temperature: Number(Number(row.temperature).toFixed(2)),
    humidity: Number(Number(row.humidity).toFixed(2)),
    powerW: Number(Number(row.power_w).toFixed(2)),
    motion: Number(row.motion) ? 1 : 0,
    smoke: Number(Number(row.smoke).toFixed(2)),
    recordedAt: String(row.recorded_at),
  };
}

function computeBatchSha256(rows) {
  const canonicalArray = rows.map(canonicalizeReading);
  const json = JSON.stringify(canonicalArray);
  return "0x" + crypto.createHash("sha256").update(json).digest("hex");
}"""
    add_code_block(doc, "Algoritma 2. Kanonik JSON Serileştirme ve SHA-256 Paket Özeti Hesaplaması", alg2)

    t9_rows = [
        ["setRole(user, role)", "ADMIN (3)", "RoleUpdated", "Cüzdana NONE/GUEST/RESIDENT/ADMIN rolü atar"],
        ["setDeviceMinRole(deviceId, minRole)", "ADMIN (3)", "DeviceMinRoleUpdated", "Cihaz bazlı asgari erişim seviyesini günceller"],
        ["hasAccess(user, minRole)", "view (herkes)", "—", "Adres yetkisinin asgari rolü karşıladığını döner"],
        ["storeBatchHash(batchId, dataHash, count)", "RESIDENT (2+)", "BatchHashStored", "32B SHA-256 özetini tek depolama slotuna mühürler"],
        ["verifyBatchHash(batchId, currentHash)", "view (herkes)", "—", "Güncel off-chain özetin zincir mührüyle eşitliğini kontrol eder"],
        ["logCriticalCommand(deviceId, action, role)", "minRole(device)", "CriticalCommandLogged", "Kapı kilidi ve güvenlik aksiyonlarını değişmez kaydeder"],
        ["storeRawString(payload)", "RESIDENT (2+)", "RawStringStored", "Yalnızca Hidayat vd. [1] gas kıyası benchmark fonksiyonu"],
    ]
    add_academic_table(
        doc,
        "Tablo 9. SmartBuildingTwin.sol Akıllı Kontrat Fonksiyonları, RBAC Kısıtları ve Olayları",
        ["Fonksiyon İmzası", "Yetki (RBAC)", "Yayınlanan Olay", "Açıklama"],
        t9_rows,
        [5.0, 2.3, 3.2, 5.5],
        font_size=8.0,
    )

    sol_code = """// blockchain/contracts/SmartBuildingTwin.sol (Solidity ^0.8.24)
function storeBatchHash(uint256 batchId, bytes32 dataHash, uint256 recordCount)
    external onlyRole(ROLE_RESIDENT)
{
    require(dataHash != bytes32(0), "Integrity: Empty hash");
    require(recordCount > 0, "Integrity: Zero record count");
    require(batchHashes[batchId] == bytes32(0), "Integrity: Batch ID already sealed");
    batchHashes[batchId] = dataHash;
    emit BatchHashStored(batchId, dataHash, recordCount, msg.sender, block.timestamp);
}

function verifyBatchHash(uint256 batchId, bytes32 currentHash) external view returns (bool) {
    bytes32 stored = batchHashes[batchId];
    return (stored != bytes32(0)) && (stored == currentHash);
}

function logCriticalCommand(string calldata deviceId, string calldata action, string calldata role)
    external
{
    uint8 requiredRole = getDeviceMinRole(deviceId);
    require(roles[msg.sender] >= requiredRole, "RBAC: Insufficient role for device");
    _criticalCommands.push(CriticalCommand(deviceId, action, role, msg.sender, block.timestamp));
    emit CriticalCommandLogged(_criticalCommands.length - 1, deviceId, action, role, msg.sender, block.timestamp);
}"""
    add_code_block(doc, "Kod Listesi 1. SmartBuildingTwin.sol Temel Bütünlük ve RBAC Fonksiyonları", sol_code)

    add_body(
        doc,
        "Önerilen hibrit yöntemin ham string yazma yaklaşımına karşı teorik gas avantajı aşağıdaki maliyet "
        "modeli ile ifade edilir. N toplam sensör kaydı sayısını, B paket büyüklüğünü (çalışmada B = 20), "
        "ḡ_raw kayıt başına ortalama ham yazma gas maliyetini ve g_batch tek bir bytes32 özet mühürleme "
        "gas maliyetini temsil etmek üzere:",
    )
    add_equation(doc, "G_raw(N) = N · ḡ_raw        ve        G_hybrid(N, B) = ⌈N / B⌉ · g_batch", 6)
    add_equation(doc, "S(N, B) = ( 1 − G_hybrid(N, B) / G_raw(N) ) × 100 %", 7)
    add_body(
        doc,
        "Denklem (6) ve (7) uyarınca ḡ_raw ≈ 99.997 gas ve g_batch ≈ 49.209 gas iken paket boyutu B = 20 "
        "seçildiğinde beklenen teorik tasarruf oranı %97,54 civarındadır; B = 100 durumunda ise teorik üst "
        "sınır %99,51 düzeyine ulaşmaktadır. Bu teorik modelin Hardhat EVM üzerindeki gerçek ölçümlerle "
        "uyumu Bölüm 4.3'te ayrıntılı olarak doğrulanmaktadır.",
    )
