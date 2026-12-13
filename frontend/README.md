# Frontend Modülü — 3B Duvar Tableti Kiosk & Temassız MR (Kişi A)

Bu modül, `React + Vite + Three.js (@react-three/fiber)` tabanlı akıllı ev dijital ikiz arayüzünü sağlar.

## Kurulum ve Çalıştırma

```powershell
cd frontend
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` adresini açın.

## Çift Modlu Çalışma (Live Backend + Demo/Mock)
- **Canlı Backend Modu:** `http://localhost:3001` üzerinde backend çalışıyorsa otomatik olarak REST ve WebSocket bağlantısı kurar.
- **Demo / Simülasyon Modu:** Backend henüz açık değilse tarayıcı içi sensör simülatörünü, gerçek `crypto.subtle` SHA-256 batch mühürlemeyi, tamper testini ve RBAC yetki kontrolünü yerel olarak çalıştırır.

## Temassız Etkileşim (Kamera MR & Ses)
- **Kamera MR (`MediaPipe Hands`):** Eller ıslak veya kirliyken ekrana dokunmadan kontrol:
  - `Açık Avuç (5 parmak)` → Hoş Geldin Modu (Giriş & Salon ışıkları)
  - `Yumruk (0 parmak)` → Evden Çıkış (Tüm ışıkları kapat)
  - `1 Parmak` → Salon ışığı aç/kapa
  - `2 Parmak` → Mutfak ışığı aç/kapa
  - `3 Parmak` → Salon kliması aç/kapa
- **Sesli Komut (`Web Speech API`, `tr-TR`):** Eller doluyken *"ışıkları aç"*, *"ışıkları kapat"*, *"evden çıkıyorum"*, *"hoş geldin"*, *"klimayı aç"*, *"klimayı kapat"* komutlarını tanır.
