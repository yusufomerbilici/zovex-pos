const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// GİZLİ ANAHTAR (Normalde .env dosyasında olmalı, şimdilik buraya yazalım)
const JWT_SECRET = process.env.JWT_SECRET || 'gizli_kelime_buraya';

exports.register = async (req, res) => {
  const { companyName, username, password } = req.body;

  try {
    // 1. Şifreyi şifrele (Hash)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 2. Önce ŞİRKETİ (Restoranı) oluştur
    // RETURNING id diyerek yeni oluşan şirketin ID'sini alıyoruz
    const companyResult = await db.query(
      'INSERT INTO companies (name) VALUES ($1) RETURNING id',
      [companyName]
    );
    const companyId = companyResult.rows[0].id;

    // 3. Şimdi bu şirkete bağlı ADMİNİ oluştur
    const userResult = await db.query(
      'INSERT INTO users (company_id, username, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, username, role',
      [companyId, username, hashedPassword, 'admin']
    );

    res.status(201).json({
      message: 'Restoran ve Admin başarıyla oluşturuldu! 🎉',
      companyId: companyId,
      user: userResult.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Kayıt işlemi başarısız.' });
  }
};

exports.addStaff = async (req, res) => {
  const { companyId } = req.user;
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Yetki yok.' });
  const { username, password, role } = req.body;
  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const result = await db.query(
      'INSERT INTO users (company_id, username, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, username, role',
      [companyId, username, hashedPassword, role]
    );
    res.status(201).json({ message: 'Personel eklendi.', user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Bu kullanıcı adı zaten alınmış.' });
    res.status(500).json({ error: 'Personel eklenemedi.' });
  }
};

exports.getStaff = async (req, res) => {
  const { companyId } = req.user;
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Yetki yok.' });
  try {
    const result = await db.query(
      'SELECT id, username, role, created_at FROM users WHERE company_id = $1 ORDER BY created_at ASC',
      [companyId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Personel listesi alınamadı.' });
  }
};

exports.deleteStaff = async (req, res) => {
  const { companyId, id: adminId } = req.user;
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Yetki yok.' });
  const { id } = req.params;
  if (parseInt(id) === adminId) return res.status(400).json({ error: 'Kendinizi silemezsiniz.' });
  try {
    const result = await db.query(
      'DELETE FROM users WHERE id = $1 AND company_id = $2 RETURNING id',
      [id, companyId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    res.json({ message: 'Personel silindi.' });
  } catch (err) {
    res.status(500).json({ error: 'Personel silinemedi.' });
  }
};

exports.changePassword = async (req, res) => {
  const { id } = req.user;
  const { currentPassword, newPassword } = req.body;
  try {
    const userRes = await db.query('SELECT * FROM users WHERE id=$1', [id]);
    const user = userRes.rows[0];
    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) return res.status(400).json({ error: 'Mevcut şifre yanlış.' });
    const hash = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [hash, id]);
    res.json({ message: 'Şifre güncellendi.' });
  } catch (err) { res.status(500).json({ error: 'Şifre güncellenemedi.' }); }
};

exports.login = async (req, res) => {
  const { username, password } = req.body;

  try {
    // 1. Kullanıcıyı bul
    const userResult = await db.query('SELECT * FROM users WHERE username = $1', [username]);
    
    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Kullanıcı bulunamadı!' });
    }

    const user = userResult.rows[0];

    // 2. Şifreyi kontrol et
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Hatalı şifre!' });
    }

    // 3. Giriş başarılıysa TOKEN (Giriş Kartı) oluştur
    const token = jwt.sign(
      { id: user.id, role: user.role, companyId: user.company_id },
      JWT_SECRET,
      { expiresIn: '1d' } // 1 gün geçerli
    );

    res.json({
      message: 'Giriş Başarılı! 🔓',
      token,
      user: { 
        id: user.id, 
        username: user.username, 
        role: user.role,
        companyId: user.company_id // <-- İŞTE EKLENEN KRİTİK KISIM BURASI
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Giriş hatası.' });
  }
};