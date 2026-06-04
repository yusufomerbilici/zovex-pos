// 1. İthalatlar (Imports) - Hepsi en tepede olmalı
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

// Dosya İthalatları
const db = require('./db');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const publicRoutes = require('./routes/publicRoutes');

// 2. Uygulama ve Sunucu Kurulumu
const app = express();
const server = http.createServer(app);

// 3. Middleware (Ara Yazılımlar)
app.use(cors());
app.use(express.json());

// 4. Socket.io Kurulumu
// Local dev'de frontend bazen 3000 disinda (3001/3002) acilabiliyor.
// Bu nedenle localhost/127.0.0.1 uzerindeki tum portlara izin veriyoruz.
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed =
        /^http:\/\/localhost:\d+$/.test(origin) ||
        /^http:\/\/127\.0\.0\.1:\d+$/.test(origin);
      if (allowed) return callback(null, true);
      return callback(new Error('Socket CORS blocked'));
    },
    methods: ["GET", "POST"]
  }
});

// Socket'i tüm uygulamada kullanılabilir yapıyoruz (Controller'lardan erişmek için)
app.set('io', io);

// Socket.io Bağlantı Olayları
io.on('connection', (socket) => {
  console.log(`Yeni bir istemci bağlandı: ${socket.id}`);

  // Test amaçlı dinleyici
  socket.on('disconnect', () => {
    console.log('Kullanıcı ayrıldı');
  });
});

// 5. Rotalar (Routes)

// Test Rotaları
app.get('/', (req, res) => {
  res.send('Restoran Yönetim Sistemi API Çalışıyor 🚀');
});

app.get('/test-db', async (req, res) => {
  try {
    const result = await db.query('SELECT NOW()');
    res.json({ 
      message: 'Veritabanı bağlantısı BAŞARILI! 🐘', 
      server_time: result.rows[0].now 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Veritabanına bağlanılamadı :(' });
  }
});

// API Rotaları (Hepsini burada topladık)
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/public', publicRoutes);

// 6. Sunucuyu Başlatma
const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`Sunucu ${PORT} portunda çalışıyor...`);
});
