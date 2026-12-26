import json
import os
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
import numpy as np

# Global publication styling
plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 10,
    "axes.titlesize": 12,
    "axes.titleweight": "bold",
    "axes.labelsize": 10.5,
    "axes.edgecolor": "#CBD5E1",
    "axes.linewidth": 0.9,
    "grid.color": "#E2E8F0",
    "grid.linestyle": "--",
    "grid.linewidth": 0.7,
    "figure.facecolor": "#FFFFFF",
    "axes.facecolor": "#FFFFFF",
    "savefig.dpi": 300,
    "savefig.bbox": "tight",
    "savefig.pad_inches": 0.25,
})

REPORT_DIR = Path(__file__).resolve().parent
PROJECT_DIR = REPORT_DIR.parent
FIG_DIR = REPORT_DIR / "figures"
FIG_DIR.mkdir(parents=True, exist_ok=True)

with open(REPORT_DIR / "experimental-metrics.json", "r", encoding="utf-8") as f:
    METRICS = json.load(f)

with open(PROJECT_DIR / "shared" / "houseConfig.json", "r", encoding="utf-8") as f:
    HOUSE_CFG = json.load(f)

# Academic color palette
NAVY = "#1E3A5F"
SLATE = "#334155"
MUTED = "#64748B"
BLUE = "#2563EB"
BLUE_SOFT = "#DBEAFE"
AMBER = "#D97706"
AMBER_SOFT = "#FEF3C7"
EMERALD = "#15803D"
EMERALD_SOFT = "#DCFCE7"
CRIMSON = "#B91C1C"
CRIMSON_SOFT = "#FEE2E2"
STONE = "#F8FAFC"
BORDER = "#94A3B8"


def draw_box(ax, x, y, w, h, title, subtitle="", fc="#FFFFFF", ec=SLATE, lw=1.4,
             title_color="#0F172A", sub_color="#475569", title_size=9.5, sub_size=7.8,
             radius=0.14):
    box = FancyBboxPatch(
        (x, y), w, h,
        boxstyle=f"round,pad=0.04,rounding_size={radius}",
        facecolor=fc, edgecolor=ec, linewidth=lw, zorder=3
    )
    ax.add_patch(box)
    if subtitle:
        ax.text(x + w / 2, y + h * 0.64, title, ha="center", va="center",
                fontsize=title_size, fontweight="bold", color=title_color, zorder=4)
        ax.text(x + w / 2, y + h * 0.30, subtitle, ha="center", va="center",
                fontsize=sub_size, color=sub_color, zorder=4, linespacing=1.28)
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center",
                fontsize=title_size, fontweight="bold", color=title_color, zorder=4)


def draw_arrow(ax, x1, y1, x2, y2, label="", color=SLATE, both=False,
               rad=0.0, lw=1.4, label_offset=(0, 0), fontsize=7.6):
    style = "<|-|>" if both else "-|>"
    arrow = FancyArrowPatch(
        (x1, y1), (x2, y2),
        arrowstyle=f"{style},head_width=4,head_length=5",
        connectionstyle=f"arc3,rad={rad}",
        color=color, linewidth=lw, zorder=5
    )
    ax.add_patch(arrow)
    if label:
        mx = (x1 + x2) / 2 + label_offset[0]
        my = (y1 + y2) / 2 + label_offset[1]
        ax.text(mx, my, label, ha="center", va="center", fontsize=fontsize,
                fontweight="bold", color=color, zorder=6,
                bbox=dict(boxstyle="round,pad=0.18", fc="white", ec="none", alpha=0.92))


# ---------------------------------------------------------------------------
# Figure 1: 3-Layer System Architecture
# ---------------------------------------------------------------------------
def make_fig01():
    fig, ax = plt.subplots(figsize=(12, 7.6))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 7.6)
    ax.axis("off")

    ax.text(6, 7.30, "Önerilen Üç Katmanlı Hibrit Dijital İkiz Sistem Mimarisi",
            ha="center", va="center", fontsize=13.5, fontweight="bold", color="#0F172A")
    ax.text(6, 7.00, "Hidayat vd. (2024) [1] kısıtlarına karşı hafif, gözlüksüz ve erişilebilir mimari  |  Ortak Şema: shared/houseConfig.json",
            ha="center", va="center", fontsize=8.6, color=MUTED)

    # Layer containers with generous white corridors between them
    layers = [
        (0.35, 5.05, 11.3, 1.62, "#EFF6FF", BLUE, "KATMAN 1 — Kullanıcı Etkileşim & Çoklu Cihaz Katmanı (Gözlüksüz 3B + Temassız MR + Ses)"),
        (0.35, 2.65, 11.3, 1.62, "#F0FDF4", EMERALD, "KATMAN 2 — Hafif IoT, Otomasyon & Off-Chain Veri Katmanı (Yerel Node.js + SQLite)"),
        (0.35, 0.25, 11.3, 1.62, "#FFFBEB", AMBER, "KATMAN 3 — Hibrit Blokzincir & RBAC Güvenlik Katmanı (SHA-256 Batch Mühür + Denetim İzi)"),
    ]
    for lx, ly, lw, lh, lfc, lec, ltitle in layers:
        rect = FancyBboxPatch((lx, ly), lw, lh, boxstyle="round,pad=0.05,rounding_size=0.16",
                              facecolor=lfc, edgecolor=lec, linewidth=1.3, zorder=1)
        ax.add_patch(rect)
        ax.text(lx + 0.2, ly + lh - 0.19, ltitle, ha="left", va="center",
                fontsize=8.5, fontweight="bold", color=lec, zorder=2)

    # Layer 1 boxes
    draw_box(ax, 0.65, 5.24, 2.55, 0.98, "Duvar Tableti 3B Kiosk",
             "React 18 + Vite + Three.js\n(4 Oda, 8 Etkileşimli Cihaz)", ec=BLUE)
    draw_box(ax, 3.45, 5.24, 2.25, 0.98, "Mobil Tarayıcı Erişimi",
             "Duyarlı Web Arayüzü\n(Eşzamanlı Çoklu Kullanıcı)", ec=BLUE)
    draw_box(ax, 5.95, 5.24, 2.65, 0.98, "Temassız Kamera MR",
             "MediaPipe Hands (21 Eklem)\n0/1/2/3/5 Parmak · 800 ms Onay", ec=BLUE)
    draw_box(ax, 8.85, 5.24, 2.50, 0.98, "Türkçe Sesli Komut",
             "Web Speech API (tr-TR)\nEller Doluyken Hızlı Sahne", ec=BLUE)

    # Layer 2 boxes
    draw_box(ax, 0.65, 2.84, 2.55, 0.98, "Express REST + WebSocket",
             "PORT 3001 · JSON Sözleşmesi\nAnlık Çift Yönlü Senkronizasyon", ec=EMERALD)
    draw_box(ax, 3.45, 2.84, 2.55, 0.98, "IoT Sensör Simülatörü",
             "2 sn Periyot · Sıcaklık, Nem,\nGüç (W), Hareket, Duman (ppm)", ec=EMERALD)
    draw_box(ax, 6.25, 2.84, 2.55, 0.98, "Otomasyon Kural Motoru",
             "Duman > 300 ppm → CRITICAL\nOtomatik Priz Kesme + Tasarruf", ec=EMERALD)
    draw_box(ax, 9.05, 2.84, 2.30, 0.98, "Off-Chain Veritabanı",
             "Yerleşik node:sqlite (WAL)\nHam Veri & Kanonik SHA-256", ec=EMERALD)

    # Layer 3 boxes
    draw_box(ax, 0.65, 0.44, 2.55, 0.98, "ethers.js Köprüsü",
             "Otomatik RPC / Gömülü EVM\nİmzalı Rol Cüzdanları (3 Adet)", ec=AMBER)
    draw_box(ax, 3.45, 0.44, 2.65, 0.98, "SmartBuildingTwin.sol",
             "storeBatchHash · verifyBatchHash\nlogCriticalCommand · RBAC", ec=AMBER)
    draw_box(ax, 6.35, 0.44, 2.45, 0.98, "RBAC Erişim Matrisi",
             "GUEST (1) < RESIDENT (2)\n< ADMIN (3) · entrance_lock", ec=AMBER)
    draw_box(ax, 9.05, 0.44, 2.30, 0.98, "Gas Kıyas Modülü",
             "storeRawString vs Batch\n%97,54 – %99,51 Tasarruf", ec=AMBER)

    # Clean vertical arrows placed strictly inside the white corridors between layers
    draw_arrow(ax, 1.92, 5.00, 1.92, 4.32, "REST / WS", color=NAVY, both=True, fontsize=7.6)
    draw_arrow(ax, 4.55, 5.00, 4.55, 4.32, "WebSocket", color=NAVY, both=True, fontsize=7.6)
    draw_arrow(ax, 7.25, 5.00, 7.25, 4.32, "CAMERA_MR_GESTURE", color=BLUE, fontsize=7.2)
    draw_arrow(ax, 10.10, 5.00, 10.10, 4.32, "VOICE_CMD", color=BLUE, fontsize=7.2)

    draw_arrow(ax, 1.92, 2.60, 1.92, 1.92, "ethers.js Tx", color=AMBER, both=True, fontsize=7.6)
    draw_arrow(ax, 4.78, 2.60, 4.78, 1.92, "RBAC Doğrulama", color=SLATE, both=True, fontsize=7.4)
    draw_arrow(ax, 7.52, 2.60, 7.52, 1.92, "Kritik Olay Log", color=CRIMSON, fontsize=7.4)
    draw_arrow(ax, 10.20, 2.60, 10.20, 1.92, "20 Kayıt → 32B Hash", color=EMERALD, fontsize=7.3)

    # Internal Layer 2 & 3 horizontal flows
    draw_arrow(ax, 3.22, 3.33, 3.43, 3.33, "", color=EMERALD, lw=1.2)
    draw_arrow(ax, 6.02, 3.33, 6.23, 3.33, "", color=EMERALD, lw=1.2)
    draw_arrow(ax, 8.82, 3.33, 9.03, 3.33, "", color=EMERALD, lw=1.2)
    draw_arrow(ax, 3.22, 0.93, 3.43, 0.93, "", color=AMBER, lw=1.2)
    draw_arrow(ax, 6.12, 0.93, 6.33, 0.93, "", color=AMBER, lw=1.2)
    draw_arrow(ax, 8.82, 0.93, 9.03, 0.93, "", color=AMBER, lw=1.2)

    plt.savefig(FIG_DIR / "fig01_system_architecture.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 2: Hybrid Batch Seal & Tamper Detection Sequence Diagram
# ---------------------------------------------------------------------------
def make_fig02():
    fig, ax = plt.subplots(figsize=(12, 7.0))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 7.0)
    ax.axis("off")

    ax.text(6, 6.72, "Hibrit (Off-Chain / On-Chain) Veri Mühürleme ve Manipülasyon Tespiti Sekans Diyagramı",
            ha="center", va="center", fontsize=12.6, fontweight="bold", color="#0F172A")

    actors = [
        (1.2, "3B Tablet / Mobil\n(React İstemci)", BLUE),
        (3.6, "Backend API\n(Express + WS)", EMERALD),
        (6.0, "Off-Chain DB\n(node:sqlite)", SLATE),
        (8.4, "Blockchain Köprüsü\n(ethers.js)", AMBER),
        (10.8, "SmartBuildingTwin\n(Hardhat EVM)", CRIMSON),
    ]

    for ax_x, label, col in actors:
        draw_box(ax, ax_x - 0.95, 5.85, 1.9, 0.62, label, fc="#F8FAFC", ec=col, lw=1.4, title_size=8.2)
        ax.plot([ax_x, ax_x], [0.35, 5.83], color="#CBD5E1", linestyle="--", linewidth=1.2, zorder=1)

    # Phase backgrounds
    p1 = FancyBboxPatch((0.25, 3.15), 11.5, 2.48, boxstyle="round,pad=0.04,rounding_size=0.12",
                        fc="#F0FDF4", ec="#86EFAC", lw=1.0, zorder=0)
    p2 = FancyBboxPatch((0.25, 0.45), 11.5, 2.48, boxstyle="round,pad=0.04,rounding_size=0.12",
                        fc="#FEF2F2", ec="#FCA5A5", lw=1.0, zorder=0)
    ax.add_patch(p1)
    ax.add_patch(p2)
    ax.text(0.42, 5.45, "FAZ A — Normal Akış: 20 Kayıtlık Kanonik SHA-256 Paket Mühürleme",
            fontsize=8.3, fontweight="bold", color=EMERALD)
    ax.text(0.42, 2.75, "FAZ B — Güvenlik Testi: Off-Chain Manipülasyon (Tamper) ve On-Chain Bütünlük Doğrulama",
            fontsize=8.3, fontweight="bold", color=CRIMSON)

    msgs_a = [
        (3.6, 6.0, 5.05, "1. INSERT 20 sensör okuması (2 sn/tick)", SLATE),
        (1.2, 3.6, 4.60, "2. POST /api/blockchain/commit-batch", BLUE),
        (3.6, 6.0, 4.20, "3. Kanonik JSON → SHA-256 özeti hesapla (32B)", EMERALD),
        (3.6, 8.4, 3.80, "4. storeBatchHash(batchId, sha256, 20)", AMBER),
        (8.4, 10.8, 3.45, "5. Tx imzala & mühürle (49.209 gas · 5,23 ms)", CRIMSON),
        (10.8, 1.2, 3.22, "6. WS: BLOCKCHAIN_COMMITTED (txHash, VERIFIED)", EMERALD),
    ]
    for x1, x2, y, lbl, col in msgs_a:
        draw_arrow(ax, x1, y, x2, y, lbl, color=col, lw=1.35, label_offset=(0, 0.13), fontsize=7.6)

    msgs_b = [
        (1.2, 3.6, 2.35, "7. POST /api/demo/tamper (kayıt değiştir)", CRIMSON),
        (3.6, 6.0, 1.98, "8. UPDATE sensor_readings (sahte sıcaklık)", CRIMSON),
        (1.2, 3.6, 1.58, "9. POST /api/blockchain/verify", BLUE),
        (3.6, 6.0, 1.22, "10. Güncel SHA-256 yeniden hesapla (actualHash)", SLATE),
        (3.6, 10.8, 0.88, "11. verifyBatchHash(id, actualHash) → false", CRIMSON),
        (10.8, 1.2, 0.58, "12. integrityStatus: TAMPERED (3,57 ms tespit)", CRIMSON),
    ]
    for x1, x2, y, lbl, col in msgs_b:
        draw_arrow(ax, x1, y, x2, y, lbl, color=col, lw=1.35, label_offset=(0, 0.13), fontsize=7.6)

    plt.savefig(FIG_DIR / "fig02_hybrid_sequence.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 3: MediaPipe Hands Pipeline & Hold-to-Confirm FSM
# ---------------------------------------------------------------------------
def make_fig03():
    fig, ax = plt.subplots(figsize=(12, 5.2))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 5.2)
    ax.axis("off")

    ax.text(6, 4.92, "Temassız Kamera MR Hattı ve Yanlış Tetikleme Önleyici Durum Makinesi (MediaPipe Hands)",
            ha="center", va="center", fontsize=12.4, fontweight="bold", color="#0F172A")
    ax.text(6, 4.62, "Islak veya kirli el senaryosunda özel MR gözlüğü gerektirmeden standart RGB kamera üzerinden kontrol",
            ha="center", va="center", fontsize=8.8, color=MUTED)

    steps = [
        (0.35, 3.05, 1.68, 1.12, "RGB Kamera", "640×480 Akış\nAynalı Ön Kamera", BLUE_SOFT, BLUE),
        (2.30, 3.05, 1.75, 1.12, "MediaPipe Hands", "21 Eklem Noktası\nGPU/WASM Çıkarım", "#E0E7FF", "#4338CA"),
        (4.32, 3.05, 1.78, 1.12, "Parmak Sayımı", "Uç-PIP Karşılaştırma\n0 / 1 / 2 / 3 / 5 Parmak", AMBER_SOFT, AMBER),
        (6.37, 3.05, 1.72, 1.12, "Sabit Tutma", "800 ms İlerleme\nÇubuğu Doğrulama", EMERALD_SOFT, EMERALD),
        (8.36, 3.05, 1.68, 1.12, "Komut Gönder", "POST /api/control\nCAMERA_MR_GESTURE", "#DCFCE7", EMERALD),
        (10.31, 3.05, 1.38, 1.12, "Soğuma Kilidi", "2000 ms Bekleme\n(Cooldown)", CRIMSON_SOFT, CRIMSON),
    ]
    for x, y, w, h, t, s, fc, ec in steps:
        draw_box(ax, x, y, w, h, t, s, fc=fc, ec=ec, title_size=8.6, sub_size=7.4)

    for i in range(len(steps) - 1):
        x1 = steps[i][0] + steps[i][2] + 0.03
        x2 = steps[i + 1][0] - 0.03
        draw_arrow(ax, x1, 3.61, x2, 3.61, "", color=SLATE, lw=1.4)

    # Loopback arrow from Cooldown to RGB Camera
    draw_arrow(ax, 11.0, 3.02, 5.21, 3.02, "Soğuma süresi sonunda yeni hareket kabul edilir",
               color=MUTED, rad=-0.16, lw=1.1, label_offset=(0, -0.34), fontsize=7.6)

    # Gesture mapping table below
    table_title = "Desteklenen El Hareketi – Cihaz / Sahne Eşleştirme Tablosu (shared/houseConfig.json)"
    ax.text(6, 2.26, table_title, ha="center", va="center", fontsize=9.8, fontweight="bold", color=NAVY)

    col_labels = ["El Hareketi Kodu", "Parmak Durumu", "Tetiklenen Aksiyon", "Hedef Cihaz / Etki", "Kaynak Etiketi"]
    rows = [
        ["CLOSED_FIST", "0 Parmak (Yumruk)", "ALL_LIGHTS_OFF", "Tüm aydınlatmaları kapatır (Evden Çıkış)", "CAMERA_MR_GESTURE"],
        ["ONE_FINGER", "1 Parmak (İşaret)", "TOGGLE_DEVICE", "Salon aydınlatmasını açar / kapatır (living_light)", "CAMERA_MR_GESTURE"],
        ["TWO_FINGERS", "2 Parmak (V İşareti)", "TOGGLE_DEVICE", "Mutfak aydınlatmasını açar / kapatır (kitchen_light)", "CAMERA_MR_GESTURE"],
        ["THREE_FINGERS", "3 Parmak", "TOGGLE_DEVICE", "Salon klimasını açar / kapatır (living_ac)", "CAMERA_MR_GESTURE"],
        ["OPEN_PALM", "5 Parmak (Açık Avuç)", "WELCOME_HOME", "Giriş ve salon ışıklarını açar (Hoş Geldin)", "CAMERA_MR_GESTURE"],
    ]

    tbl = ax.table(cellText=rows, colLabels=col_labels, loc="bottom",
                   colWidths=[0.135, 0.165, 0.145, 0.375, 0.18],
                   bbox=[0.02, 0.04, 0.96, 0.35], cellLoc="center")
    tbl.auto_set_font_size(False)
    tbl.set_fontsize(7.6)
    for (r, c), cell in tbl.get_celld().items():
        cell.set_edgecolor("#CBD5E1")
        if r == 0:
            cell.set_facecolor(NAVY)
            cell.set_text_props(color="white", fontweight="bold")
        else:
            cell.set_facecolor("#F8FAFC" if r % 2 == 1 else "#FFFFFF")
            if c == 0:
                cell.set_text_props(fontweight="bold", color=SLATE)

    plt.savefig(FIG_DIR / "fig03_mediapipe_fsm.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 4: Gas Cost Comparison & Savings (%)
# ---------------------------------------------------------------------------
def make_fig04():
    gb = METRICS["gasBenchmark"]
    scenarios = gb["scenarios"]
    labels = [f"{s['recordCount']} Kayıt" for s in scenarios]
    base_gas = [s["baselineGas"] for s in scenarios]
    hyb_gas = [s["hybridGas"] for s in scenarios]
    savings = [s["savingsPercent"] for s in scenarios]

    x = np.arange(len(labels))
    w = 0.36

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5.4), gridspec_kw={"width_ratios": [1.35, 1]})
    fig.suptitle("Blokzincir Gas Maliyeti ve Tasarruf Oranı Karşılaştırması (Gerçek Hardhat EVM Ölçümü)",
                 fontsize=12.6, fontweight="bold", y=1.01, color="#0F172A")

    b1 = ax1.bar(x - w / 2, base_gas, width=w, color=CRIMSON, alpha=0.88, label="Baz Yöntem (storeRawString)")
    b2 = ax1.bar(x + w / 2, hyb_gas, width=w, color=EMERALD, alpha=0.9, label="Önerilen Hibrit (storeBatchHash)")
    ax1.axhline(gb["paperReferenceSingleTxGas"], color=AMBER, linestyle="--", linewidth=1.4,
                label=f"Hidayat vd. [1] Tekil İşlem ({gb['paperReferenceSingleTxGas']:,} gas)")

    ax1.set_yscale("log")
    ax1.set_ylim(10000, 35000000)
    ax1.set_xticks(x)
    ax1.set_xticklabels(labels, fontweight="bold")
    ax1.set_ylabel("Toplam Gas Tüketimi (Logaritmik Ölçek)")
    ax1.set_title("Toplam İşlem Gas Maliyeti")
    ax1.grid(axis="y", which="major")
    ax1.legend(loc="upper left", fontsize=8.1, frameon=True, facecolor="white")

    for bar in b1:
        val = bar.get_height()
        ax1.text(bar.get_x() + bar.get_width() / 2, val * 1.18,
                 f"{val:,.0f}".replace(",", "."), ha="center", va="bottom",
                 fontsize=7.3, fontweight="bold", color=CRIMSON, rotation=0)
    for bar in b2:
        val = bar.get_height()
        ax1.text(bar.get_x() + bar.get_width() / 2, val * 1.18,
                 f"{val:,.0f}".replace(",", "."), ha="center", va="bottom",
                 fontsize=7.3, fontweight="bold", color=EMERALD)

    b3 = ax2.bar(x, savings, width=0.52, color=BLUE, alpha=0.9)
    ax2.set_ylim(0, 115)
    ax2.set_xticks(x)
    ax2.set_xticklabels(labels, fontweight="bold")
    ax2.set_ylabel("Gas Tasarruf Oranı (%)")
    ax2.set_title("Baz Yönteme Göre Tasarruf (%)")
    ax2.grid(axis="y")
    for bar in b3:
        val = bar.get_height()
        ax2.text(bar.get_x() + bar.get_width() / 2, val + 2.2,
                 f"%{val:.2f}".replace(".", ","), ha="center", va="bottom",
                 fontsize=9.2, fontweight="bold", color=NAVY)

    plt.tight_layout()
    plt.savefig(FIG_DIR / "fig04_gas_comparison.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 5: 12-Sample Resource & Latency Profile (parallel to Hidayat Table II)
# ---------------------------------------------------------------------------
def make_fig05():
    prof = METRICS["resourceProfile12Samples"]
    samples = prof["samples"]
    summary = prof["summary"]

    xs = [s["sample"] for s in samples]
    rss = [s["rssMb"] for s in samples]
    heap = [s["heapUsedMb"] for s in samples]
    http_lat = [s["avgControlLatencyMs"] for s in samples]
    ws_lat = [s["avgWsLatencyMs"] for s in samples]

    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11.5, 6.8), sharex=True)
    fig.suptitle("12 Örneklemli Sistem Bellek Kullanımı ve Gerçek Zamanlı Tepki Gecikmesi Profili",
                 fontsize=12.6, fontweight="bold", y=0.995, color="#0F172A")

    # Top subplot: RAM (RSS & Heap)
    ax1.plot(xs, rss, marker="o", color=NAVY, linewidth=2.1, markersize=6, label="RSS Bellek (MB)")
    ax1.axhline(summary["avgRssMb"], color=NAVY, linestyle="--", linewidth=1.2, alpha=0.65,
                label=f"Ort. RSS: {summary['avgRssMb']} MB (Host RAM %{summary['avgRamPercentOfHost']})")
    ax1.plot(xs, heap, marker="s", color=EMERALD, linewidth=2.0, markersize=5.5, label="V8 Heap Bellek (MB)")
    ax1.axhline(summary["avgHeapUsedMb"], color=EMERALD, linestyle="--", linewidth=1.2, alpha=0.65,
                label=f"Ort. Heap: {summary['avgHeapUsedMb']} MB")

    ax1.set_ylim(0, 175)
    ax1.set_ylabel("Bellek Tüketimi (MB)")
    ax1.set_title("Hafif Node.js + node:sqlite + Gömülü EVM Sürecinin Bellek Kararlılığı")
    ax1.grid(True)
    ax1.legend(loc="center right", fontsize=8.3, ncol=2, frameon=True, facecolor="white")

    # Callout comparing against Hidayat VMware ESXi
    ax1.text(1.1, 148,
             "Karşılaştırma: Hidayat vd. [1] VMware ESXi → 6 GB tahsis, ort. %61,83 RAM kullanımı (~3.710 MB)",
             fontsize=8.0, color=CRIMSON, fontweight="bold",
             bbox=dict(boxstyle="round,pad=0.3", fc=CRIMSON_SOFT, ec=CRIMSON, lw=0.8))

    # Bottom subplot: HTTP & WS latency
    ax2.plot(xs, http_lat, marker="o", color=BLUE, linewidth=2.1, markersize=6, label="HTTP Komut Gecikmesi (ms)")
    ax2.axhline(summary["avgControlLatencyMs"], color=BLUE, linestyle="--", linewidth=1.2, alpha=0.7,
                label=f"Ort. HTTP: {summary['avgControlLatencyMs']} ms (P95: {summary['p95ControlLatencyMs']} ms)")
    ax2.plot(xs, ws_lat, marker="^", color=AMBER, linewidth=2.0, markersize=6, label="WebSocket Yayın Gecikmesi (ms)")
    ax2.axhline(summary["avgWsLatencyMs"], color=AMBER, linestyle="--", linewidth=1.2, alpha=0.7,
                label=f"Ort. WS: {summary['avgWsLatencyMs']} ms")

    ax2.set_xticks(xs)
    ax2.set_ylim(0, 12.5)
    ax2.set_xlabel("Örnek Numarası (Hidayat vd. [1] Tablo II ile paralel 12 pencere; toplam 60 kontrol isteği)")
    ax2.set_ylabel("Ortalama Gecikme (ms)")
    ax2.set_title("Uçtan Uca Komut ve İstemci Senkronizasyon Gecikmeleri")
    ax2.grid(True)
    ax2.legend(loc="upper right", fontsize=8.3, ncol=2, frameon=True, facecolor="white")

    plt.tight_layout(rect=[0, 0, 1, 0.97])
    plt.savefig(FIG_DIR / "fig05_resource_12samples.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 6: Operation Latency Breakdown
# ---------------------------------------------------------------------------
def make_fig06():
    s = METRICS["resourceProfile12Samples"]["summary"]
    bp = METRICS["blockchainPerformance"]
    iv = METRICS["integrityVerification"]
    rbac_admin = [c for c in METRICS["rbacSecurityMatrix"]["cases"] if c["role"] == "ADMIN"][0]
    smoke = METRICS["smokeSafetyTest"]

    items = [
        ("Tamper (Manipüle) Doğrulama", iv["tamperedCheck"]["latencyMs"], CRIMSON),
        ("WebSocket İstemci Bildirimi (ort.)", s["avgWsLatencyMs"], AMBER),
        ("Temiz SHA-256 Doğrulama", iv["cleanCheck"]["latencyMs"], EMERALD),
        ("HTTP Cihaz Kontrolü (60 istek ort.)", s["avgControlLatencyMs"], BLUE),
        ("ADMIN Kapı Kilidi (On-Chain Log)", rbac_admin["latencyMs"], NAVY),
        ("20 Kayıtlık Batch Mühürleme (ort.)", bp["avgBatchCommitLatencyMs"], EMERALD),
        ("Duman Alarmı + Oto. Priz Kesme", smoke["latencyMs"], CRIMSON),
        ("HTTP Cihaz Kontrolü (P95 Üst Sınır)", s["p95ControlLatencyMs"], SLATE),
    ]

    names = [x[0] for x in items]
    vals = [x[1] for x in items]
    cols = [x[2] for x in items]
    y = np.arange(len(names))

    fig, ax = plt.subplots(figsize=(11, 5.2))
    bars = ax.barh(y, vals, height=0.62, color=cols, alpha=0.88)
    ax.set_yticks(y)
    ax.set_yticklabels(names, fontweight="bold", fontsize=9.2)
    ax.invert_yaxis()
    ax.set_xlim(0, 7.6)
    ax.set_xlabel("Ölçülen Gerçek Süre (ms)")
    ax.set_title("Sistem İşlemlerinin Ortalama Uçtan Uca Tepki Gecikmeleri (ms)", pad=12)
    ax.grid(axis="x")

    for bar in bars:
        v = bar.get_width()
        ax.text(v + 0.12, bar.get_y() + bar.get_height() / 2,
                f"{v:.2f} ms".replace(".", ","), va="center", ha="left",
                fontsize=9.0, fontweight="bold", color="#0F172A")

    plt.tight_layout(rect=[0, 0.05, 1, 1])
    fig.text(0.98, 0.015,
             "Not: İnsan algısında anlık etkileşim eşiği ≈ 100 ms olup ölçülen tüm işlemler bu eşiğin çok altındadır.",
             ha="right", va="bottom", fontsize=8.0, color=MUTED, style="italic")
    plt.savefig(FIG_DIR / "fig06_latency_breakdown.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Figure 7: RBAC Access Control & Security Verification Matrix
# ---------------------------------------------------------------------------
def make_fig07():
    roles = ["GUEST", "RESIDENT", "ADMIN"]
    role_level = {"GUEST": 1, "RESIDENT": 2, "ADMIN": 3}
    role_labels = ["Misafir\n(GUEST = 1)", "Ev Sakini\n(RESIDENT = 2)", "Yönetici\n(ADMIN = 3)"]

    devices = HOUSE_CFG["devices"]
    dev_labels = [f"{d['name']}\n({d['id']})" for d in devices]

    tested_map = {}
    for c in METRICS["rbacSecurityMatrix"]["cases"]:
        tested_map[(c["role"], c["deviceId"])] = c

    fig, ax = plt.subplots(figsize=(11.2, 5.4))
    n_rows, n_cols = len(roles), len(devices)

    for r_idx, role in enumerate(roles):
        for c_idx, dev in enumerate(devices):
            allowed = role_level[role] >= role_level[dev["minRole"]]
            fc = EMERALD_SOFT if allowed else CRIMSON_SOFT
            ec = EMERALD if allowed else CRIMSON
            txt_col = EMERALD if allowed else CRIMSON

            rect = mpatches.FancyBboxPatch(
                (c_idx + 0.06, n_rows - 1 - r_idx + 0.08), 0.88, 0.84,
                boxstyle="round,pad=0.02,rounding_size=0.08",
                facecolor=fc, edgecolor=ec, linewidth=1.2
            )
            ax.add_patch(rect)

            base_text = "İZİN\n200 OK" if allowed else "ENGEL\n403 RBAC"
            tc = tested_map.get((role, dev["id"]))
            if tc:
                badge = "✓ E2E" if tc["passed"] else "✗ HATA"
                ax.text(c_idx + 0.5, n_rows - 1 - r_idx + 0.58, base_text,
                        ha="center", va="center", fontsize=8.0, fontweight="bold", color=txt_col)
                ax.text(c_idx + 0.5, n_rows - 1 - r_idx + 0.25, badge,
                        ha="center", va="center", fontsize=6.9, fontweight="bold",
                        color="white",
                        bbox=dict(boxstyle="round,pad=0.18", fc=ec, ec="none"))
            else:
                ax.text(c_idx + 0.5, n_rows - 1 - r_idx + 0.5, base_text,
                        ha="center", va="center", fontsize=8.0, fontweight="bold", color=txt_col)

    ax.set_xlim(0, n_cols)
    ax.set_ylim(0, n_rows)
    ax.set_xticks(np.arange(n_cols) + 0.5)
    ax.set_xticklabels(dev_labels, fontsize=7.6, fontweight="bold", rotation=18, ha="right")
    ax.set_yticks(np.arange(n_rows) + 0.5)
    ax.set_yticklabels(list(reversed(role_labels)), fontsize=9.2, fontweight="bold")
    ax.tick_params(length=0)
    for spine in ax.spines.values():
        spine.set_visible(False)

    ax.set_title("SmartBuildingTwin.sol & REST API Rol Tabanlı Erişim Kontrolü (RBAC) Doğrulama Matrisi",
                 fontsize=12.0, fontweight="bold", pad=16)
    ax.text(n_cols / 2, -0.58,
            "Toplam 6/6 E2E güvenlik senaryosu doğrulandı (✓ E2E işaretli hücreler). "
            "ADMIN'in entrance_lock işlemi zincire değişmez txHash ile kaydedilir.",
            ha="center", va="center", fontsize=8.2, color=MUTED)

    plt.tight_layout()
    plt.savefig(FIG_DIR / "fig07_rbac_matrix.png")
    plt.close(fig)


if __name__ == "__main__":
    make_fig01()
    make_fig02()
    make_fig03()
    make_fig04()
    make_fig05()
    make_fig06()
    make_fig07()
    print(f"Generated 7 publication-grade figures in {FIG_DIR}")
