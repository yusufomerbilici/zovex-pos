# HW6 — Kaynak Kod Teslimi

## 📦 Proje Yapısı

Tam kaynak kod proje kökünde:

```
zovex_gemini/
├── backend/      ← Node.js + Express + Socket.io
├── frontend/     ← Next.js 16 (App Router)
└── diagramv3/    ← Tüm UML diyagramları (HW1–HW5)
```

## 🌐 Git Repository

```
[Buraya GitHub repo URL'si eklenecek]
```

## ⚙️ Kurulum ve Çalıştırma

### Gereksinimler
- Node.js 18+
- PostgreSQL 14+
- npm

### 1) Veritabanı
```sql
CREATE DATABASE zovexgemini_db;
```

### 2) Backend
```bash
cd backend
npm install

# .env dosyası oluştur:
echo "PORT=5001" > .env
echo "DATABASE_URL=postgres://USER@localhost:5432/zovexgemini_db" >> .env
echo "JWT_SECRET=gizli_kelime" >> .env

# Tabloları kur (örnek SQL):
# - companies (id, name, created_at)
# - users (id, company_id, username, password_hash, role, created_at)
# - products (id, company_id, name, price, category, description, image_url, created_at)
# - orders (id, company_id, table_no, status, total_amount, paid_amount, created_at)
# - order_items (id, order_id, product_id, quantity, notes, created_at)

node server.js
# → Sunucu 5001 portunda çalışır
```

### 3) Frontend
```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

## 👥 Test Kullanıcıları

| Kullanıcı | Şifre | Yönlendirme |
|-----------|-------|-------------|
| `admin` | `123456` | `/admin` — Müdür Paneli |
| `garson` | `123456` | `/waiter` — Garson Paneli |
| `mutfak` | `123456` | `/kitchen` — Mutfak Ekranı |

Müşteri menüsü (giriş gerektirmez):
```
http://localhost:3000/menu?company=1
```

## 🏗️ OOP Prensipleri (HW6 İsterleri)

### Encapsulation (Kapsülleme)
- Veritabanı erişimi `db.js` üzerinden tek noktadan
- Şifre hash'leme `authController` içinde private
- JWT secret `.env` dosyasında

### Inheritance (Kalıtım)
- `User` (abstract) → `Admin`, `Waiter`, `Chef`
- Class Diagram'da (`diagramv3/HW1/class_diagram.png`) gösterilmiştir

### Polymorphism (Çok Biçimlilik)
- `User.login()` rolden bağımsız çağrılır, role göre `redirectByRole()` farklı panele yönlendirir
- `Order.registerPayment()` kısmi ve tam ödemede aynı arayüzle çalışır

### Temiz, Modüler Kod
- Backend: `routes/` → `controllers/` → `db.js` katmanlı yapı
- Frontend: her panel ayrı dosyada (`app/{login,admin,waiter,kitchen,menu}/page.js`)
- Middleware: `verifyToken` her korumalı endpoint'te tek noktada

## 📐 Tüm Diyagramlar

`../diagramv3/` klasöründe — HW1, HW2, HW3, HW5 için `.puml` kaynak + `.png` çıktı.
