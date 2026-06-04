# Zovex POS — Restoran Yönetim Sistemi

Modern, gerçek zamanlı (Socket.io) bir restoran POS sistemi. Müdür, garson ve mutfak için ayrı paneller; müşteriler için QR ile açılan dijital menü.

## 📦 Proje Yapısı

```
zovex_gemini/
├── backend/          → Node.js + Express + Socket.io + PostgreSQL
├── frontend/         → Next.js 16 (App Router) + Tailwind CSS
└── diagramv3/        → Tüm UML diyagramları (HW1, HW2, HW3, HW5, HW6)
```

## 🛠️ Teknolojiler

- **Frontend:** Next.js 16, React, Tailwind CSS, Axios, socket.io-client
- **Backend:** Node.js, Express, Socket.io, JWT, bcrypt, pg (PostgreSQL)
- **Veritabanı:** PostgreSQL — `companies`, `users`, `products`, `orders`, `order_items`
- **Diğer:** Playfair Display fontu, QuickChart QR API

## 🚀 Kurulum

### Gereksinimler
- Node.js 18+
- PostgreSQL 14+

### 1) Veritabanı
```sql
CREATE DATABASE zovexgemini_db;
```

### 2) Backend
```bash
cd backend
npm install
cp .env.example .env       # değişkenleri kendi sisteminize göre güncelleyin
node server.js             # → http://localhost:5001
```

### 3) Frontend
```bash
cd frontend
npm install
npm run dev                # → http://localhost:3000
```

## 👥 Test Kullanıcıları

İlk çalıştırmada admin'i `POST /api/auth/register` ile oluşturabilirsiniz. Demo amaçlı:

| Kullanıcı | Şifre | Panel |
|-----------|-------|-------|
| `admin` | `123456` | `/admin` — Müdür |
| `garson` | `123456` | `/waiter` — Garson |
| `mutfak` | `123456` | `/kitchen` — Mutfak |

Müşteri menüsü (giriş gerektirmez):
```
http://localhost:3000/menu?company=1
```

## 🎯 Özellikler

### 👔 Admin
- Ürün ve personel CRUD
- Dashboard (günlük ciro, sipariş sayısı, açık masa)
- 60 günlük rapor (en çok satan, ortalama günlük)
- QR kod ile müşteri menüsü
- Şifre değiştirme

### 🧑‍💼 Garson
- Masa haritası (🟢 boş / 🔴 dolu)
- Kategori filtreli menü
- Sepet (adet kontrolü + not ekleme)
- Kısmi/tam ödeme (Kart/Nakit)
- Fiş yazdırma
- Hazır siparişler için ses bildirimi

### 👨‍🍳 Mutfak
- Bekleyen siparişler kartlarla (süre + renk uyarısı)
- "1 Gönder" — kısmi hazır bildirimi
- Yeni sipariş için zil sesi
- Real-time Socket.io ile anlık güncelleme

### 🍽️ Müşteri Menüsü
- QR ile direkt erişim
- Kategori navigasyonu (yatay büyük menübar)
- Resimli + açıklamalı ürünler
- Mobil dostu

## 📐 UML Diyagramları

`diagramv3/` klasöründe — her HW için `.puml` kaynak + `.png` çıktı:

| Ödev | İçerik |
|------|--------|
| HW1 | Project Plan (Excel) + Use Case + Class |
| HW2 | Detaylı Class + Sequence |
| HW3 | Component + Communication + Object |
| HW5 | State Machine + Activity |
| HW6 | Bu kaynak kod (Git repo) |

Yeniden render etmek için: `cd diagramv3 && ./render.sh`

## 🔒 Güvenlik

- JWT token tabanlı kimlik doğrulama
- bcrypt ile şifre hashleme
- Rol bazlı yetkilendirme (`verifyToken` middleware)
- Multi-tenant: her şirket sadece kendi verisini görür (`company_id`)

## 📜 Lisans

Akademik proje. MIT lisansı altında dağıtılabilir.
