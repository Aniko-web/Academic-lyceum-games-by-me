# 🏛️ AKADEMIK LITSEY O‘YINLAR TO‘PLAMI

> **Pedagogik Platforma**: *Akademik litsey o‘quvchi-yoshlari uchun interaktiv, intellektual va ma’naviy-ma’rifiy o‘yinlar to‘plami portali*  
> **Texnologiyalar**: React 19 + TypeScript + Vite + Tailwind CSS + FastAPI (Python)  
> **Format**: Yagona modulli veb-platforma (Portal Hub + O‘yinlar integratsiyasi)

---

## 🌟 Platforma Haqida

**“Akademik Litsey O‘yinlar To‘plami”** — litsey talabalarining darsdan tashqari vaqtini mazmunli tashkil etish, milliy qadriyatlarga sadoqat, tahliliy fikrlash, zakovat va fanlararo integratsiyani kuchaytirishga qaratilgan innovatsion gamifikatsiya tizimi.

Platforma o‘zida akademik litseyning barcha asosiy yo‘nalishlarini qamrab oluvchi o‘yinlar katalogini birlashtiradi:

1. 🚀 **Kosmik Missiya: Impuls Manevri** *(FAOL O‘YIN)* — Impulsning saqlanish qonuniga asoslangan 5 bosqichli fizika simulyatori (reaktiv harakat, elastik/noelastik to‘qnashuvlar, raketa bo‘linishi), jonli vektorlar va reyting jadvali.
2. 🛡️ **Kiber-Qalqon: Raqamli Xavfsizlik** *(FAOL O‘YIN)* — Litsey o‘quvchilari uchun kiberxavfsizlik va shaxsiy ma’lumotlar himoyasi tahlilchisi simulyatori. 15 ta kiber-hujum va fishing vaziyatlari, Reigns/Tinder uslubidagi swipe boshqaruv, Web Audio API va kiber-audit tahlili.
3. 🏘️ **Mahalla: Bir Kun** *(FAOL O‘YIN)* — Ma’naviyat, mehr-oqibat, kattalarga hurmat va mahalla qadriyatlari simulyatori. 9 ta hayotiy vaziyat va 5 ta ma’naviy mezon.
4. 🦉 **Zakovat: Litsey Ringi** *(Tez kunda)* — Aniq va gumanitar fanlar bo‘yicha tezkor savol-javob va intellektual jang.
5. 📐 **Al-Xorazmiy: Mantiq Labirinti** *(Tez kunda)* — Fazoviy geometriya, tenglamalar va algoritmik boshqotirmalar.
6. 📜 **Jadidlar Izidan: Tafakkur Sadosi** *(Tez kunda)* — Ma’rifatparvar allomalar merosi, adabiy kvest va milliy matbuot tarixi.
7. 🔬 **STEM: Koinot va Zarracha** *(Tez kunda)* — Virtual fizika va kimyo laboratoriyasi, modellashtirish.

---

## 🚀 Ishga Tushirish

### 1-usul: Yagona skript orqali (Tavsiya etiladi)

Loyiha ildizida quyidagi buyruqni bering:

```bash
./run.sh
```

Brauzerda ochiladi: **`http://127.0.0.1:5173`**

### 2-usul: Frontendni alohida ishga tushirish

```bash
npm install
npm run dev
```

Production build tayyorlash:

```bash
npm run build
```

---

## 📁 Loyiha Strukturasi

```
Akademik litsey oyinlar toplami/
├── index.html                     # Yagona kirish HTML fayli
├── package.json                   # Yagona frontend paket va skriptlar
├── vite.config.ts                 # Vite konfiguratsiyasi (base: './')
├── tailwind.config.js             # Umumiy dizayn va ranglar tizimi
├── run.sh                         # Frontend + Backend ishga tushiruvchi skript
├── README.md                      # Qo'llanma
│
├── backend/                       # Ixtiyoriy FastAPI Python backend server (Mahalla uchun)
│   ├── app/
│   │   ├── routers/               # game, session, news routerlari
│   │   └── services/              # scoring algoritmlari
│   └── run.py
│
└── src/                           # Yagona Frontend (Portal + Barcha O'yinlar)
    ├── components/
    │   ├── portal/                # 🏛️ AKADEMIK LITSEY PORTALI KOMPONENTLARI
    │   │   ├── PortalHeader.tsx       # Yuqori navigatsiya va qidiruv
    │   │   ├── PortalHero.tsx         # Katta banner va faol o'yinlar
    │   │   ├── CategoryPills.tsx      # Toifalar filtri
    │   │   ├── GameCard.tsx           # O'yinlar kartochkalari
    │   │   ├── GameDetailsModal.tsx   # O'yin ma'lumotlari modali
    │   │   ├── LyceumValuesSection.tsx# Pedagogik metodologiya
    │   │   └── PortalFooter.tsx       # Rasmiy footer
    │   │
    │   ├── games/
    │   │   ├── mahalla/               # 🏘️ MAHALLA O'YINI MODULI
    │   │   │   └── MahallaGameView.tsx# O'yin oqimi + Portalga qaytish paneli
    │   │   │
    │   │   ├── cyber/                 # 🛡️ KIBERXAVFSIZLIK O'YINI MODULI
    │   │   │   ├── CyberGameView.tsx  # Kiber-missiyalar oqimi + Boshqaruv
    │   │   │   ├── GameCard.tsx       # Swipe va interaktiv kartochkalar
    │   │   │   └── Header.tsx         # Kiber-metrikalar va HUD
    │   │   │
    │   │   └── kosmik/                # 🚀 KOSMIK MISSIYA FIZIKA SIMULYATORI
    │   │       ├── KosmikGameView.tsx # 5 bosqichli impuls simulyatori + Reyting
    │   │       └── kosmik.css         # Izolyatsiyalangan kosmik dizayn stillari
    │   │
    │   └── screens/                   # Mahalla o'yini ekranlari
    │
    ├── data/
    │   └── portalGames.ts         # Barcha litsey o'yinlari ma'lumotlar bazasi
    ├── types/
    │   └── portal.ts              # Portal turlari
    └── App.tsx                    # Yagona yo'naltiruvchi (Routing: Portal <-> O'yinlar)
```
