// controllers/orderController.js
const db = require('../db');

// YENİ: SİSTEM BAŞLARKEN VERİTABANINI OTOMATİK GÜNCELLEYEN SİHİRLİ KOD
// (Parçalı ödemeleri tutabilmek için orders tablosuna paid_amount sütunu ekler)
const setupDB = async () => {
  try {
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(10,2) DEFAULT 0;`);
  } catch (err) { console.log("DB Setup error:", err); }
};
setupDB();

exports.createOrder = async (req, res) => {
  const { table_no, items } = req.body;
  const { companyId } = req.user; 
  const io = req.app.get('io');

  try {
    const orderResult = await db.query(
      'INSERT INTO orders (company_id, table_no, status, total_amount, paid_amount) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [companyId, table_no, 'pending', 0, 0]
    );
    const newOrder = orderResult.rows[0];

    let totalAmount = 0;
    const detailedItems = []; 

    for (const item of items) {
      const productRes = await db.query('SELECT price, name FROM products WHERE id = $1', [item.product_id]);
      const product = productRes.rows[0];
      
      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      const noteData = { text: item.note || '' };

      await db.query(
        'INSERT INTO order_items (order_id, product_id, quantity, notes) VALUES ($1, $2, $3, $4)',
        [newOrder.id, item.product_id, item.quantity, noteData] 
      );

      detailedItems.push({ name: product.name, quantity: item.quantity, note: item.note || '' });
    }

    await db.query('UPDATE orders SET total_amount = $1 WHERE id = $2', [totalAmount, newOrder.id]);
    newOrder.total_amount = totalAmount; 
    newOrder.items = detailedItems; 

    io.emit('new_order', newOrder); 
    res.status(201).json({ message: 'Sipariş Mutfağa İletildi!', order: newOrder });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Sipariş oluşturulamadı.' });
  }
};

exports.markOrderReady = async (req, res) => {
  const { id } = req.params;
  const io = req.app.get('io');
  try {
    // Sadece pending olan siparişler ready yapılabilir — kapatılmış sipariş geri açılmasın
    const result = await db.query("UPDATE orders SET status = 'ready' WHERE id = $1 AND status = 'pending' RETURNING *", [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Sipariş bulunamadı.' });
    io.emit('order_ready', result.rows[0]);
    res.json({ message: 'Hazır!', order: result.rows[0] });
  } catch (err) { res.status(500).json({ error: 'Hata.' }); }
};

exports.notifyPartial = async (req, res) => {
  const { id } = req.params;
  const { itemName, quantity } = req.body;
  const io = req.app.get('io');
  try {
    const result = await db.query('SELECT table_no FROM orders WHERE id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Bulunamadı.' });
    io.emit('partial_ready', { id: `partial-${Date.now()}`, orderId: id, table_no: result.rows[0].table_no, itemName, quantity, isPartial: true });
    res.json({ message: 'Kısmi bildirim gönderildi!' });
  } catch (err) { res.status(500).json({ error: 'Hata.' }); }
};

// Günlük istatistikler — son 24 saat
exports.getStats = async (req, res) => {
  const { companyId } = req.user;
  try {
    const rev = await db.query(
      `SELECT COALESCE(SUM(total_amount),0) as revenue, COUNT(*) as order_count
       FROM orders WHERE company_id=$1 AND status='closed' AND created_at >= NOW() - INTERVAL '24 hours'`,
      [companyId]
    );
    const top = await db.query(
      `SELECT p.name, SUM(oi.quantity) as total
       FROM order_items oi JOIN orders o ON oi.order_id=o.id JOIN products p ON oi.product_id=p.id
       WHERE o.company_id=$1 AND o.created_at >= NOW() - INTERVAL '24 hours'
       GROUP BY p.name ORDER BY total DESC LIMIT 1`,
      [companyId]
    );
    const open = await db.query(
      `SELECT COUNT(DISTINCT table_no) as open_tables FROM orders WHERE company_id=$1 AND status!='closed'`,
      [companyId]
    );
    const pending = await db.query(
      `SELECT COUNT(*) as pending FROM orders WHERE company_id=$1 AND status='pending'`,
      [companyId]
    );
    res.json({
      revenue: parseFloat(rev.rows[0].revenue || 0),
      order_count: parseInt(rev.rows[0].order_count || 0),
      top_product: top.rows[0]?.name || '-',
      top_product_count: parseInt(top.rows[0]?.total || 0),
      open_tables: parseInt(open.rows[0].open_tables || 0),
      pending_orders: parseInt(pending.rows[0].pending || 0)
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// Tarihe göre günlük rapor (son 30 gün)
exports.getDailyReport = async (req, res) => {
  const { companyId } = req.user;
  try {
    const result = await db.query(
      `SELECT
         TO_CHAR(DATE(created_at), 'YYYY-MM-DD') as day,
         COUNT(*) as order_count,
         COALESCE(SUM(total_amount),0) as revenue,
         COUNT(DISTINCT table_no) as table_count
       FROM orders
       WHERE company_id=$1 AND status='closed' AND created_at >= NOW() - INTERVAL '60 days'
       GROUP BY DATE(created_at)
       ORDER BY DATE(created_at) DESC`,
      [companyId]
    );

    const topByDay = await db.query(
      `SELECT
         TO_CHAR(DATE(o.created_at), 'YYYY-MM-DD') as day,
         p.name,
         SUM(oi.quantity) as qty,
         RANK() OVER (PARTITION BY DATE(o.created_at) ORDER BY SUM(oi.quantity) DESC) as rnk
       FROM order_items oi
       JOIN orders o ON oi.order_id=o.id
       JOIN products p ON oi.product_id=p.id
       WHERE o.company_id=$1 AND o.created_at >= NOW() - INTERVAL '60 days'
       GROUP BY DATE(o.created_at), p.name`,
      [companyId]
    );
    const topMap = {};
    topByDay.rows.filter(r => r.rnk == 1).forEach(r => {
      topMap[r.day] = r.name;
    });

    const days = result.rows.map(r => ({
      day: r.day,
      order_count: parseInt(r.order_count),
      revenue: parseFloat(r.revenue),
      table_count: parseInt(r.table_count),
      top_product: topMap[r.day] || '-'
    }));

    res.json(days);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// Sipariş geçmişi (kapalı siparişler)
exports.getOrderHistory = async (req, res) => {
  const { companyId } = req.user;
  try {
    const result = await db.query(
      `SELECT * FROM orders WHERE company_id=$1 AND status='closed' ORDER BY created_at DESC LIMIT 100`,
      [companyId]
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// Dolu masaları getir — sadece borcu kalan masalar
exports.getActiveTables = async (req, res) => {
  const { companyId } = req.user;
  try {
    // Kalan borcu olan masalar dolu sayılır
    const result = await db.query(
      `SELECT table_no
       FROM orders
       WHERE company_id = $1 AND status != 'closed'
       GROUP BY table_no
       HAVING SUM(total_amount) - SUM(COALESCE(paid_amount, 0)) > 0`,
      [companyId]
    );

    // Bonus: tamamen ödenmiş ama açık kalan kayıtları otomatik kapat (kendini düzelten sistem)
    await db.query(
      `UPDATE orders SET status = 'closed'
       WHERE company_id = $1 AND status != 'closed' AND total_amount > 0 AND paid_amount >= total_amount
         AND table_no NOT IN (
           SELECT table_no FROM orders
           WHERE company_id = $1 AND status != 'closed'
           GROUP BY table_no
           HAVING SUM(total_amount) - SUM(COALESCE(paid_amount, 0)) > 0
         )`,
      [companyId]
    );

    res.json(result.rows.map(r => r.table_no));
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// YENİ 1: Mutfakta F5 atıldığında bekleyen siparişleri getiren fonksiyon
exports.getKitchenOrders = async (req, res) => {
  const { companyId } = req.user;
  try {
    // Sadece henüz mutfakta bekleyen (pending) siparişleri getirir
    const result = await db.query("SELECT * FROM orders WHERE company_id = $1 AND status = 'pending' ORDER BY id ASC", [companyId]);
    const orders = result.rows;

    for (let order of orders) {
      const itemsRes = await db.query(
        "SELECT oi.quantity, oi.notes as note, p.name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1",
        [order.id]
      );
      order.items = itemsRes.rows.map(item => ({
        name: item.name,
        quantity: item.quantity,
        note: item.note && item.note.text ? item.note.text : ''
      }));
    }
    res.json(orders);
  } catch (err) { res.status(500).json({ error: 'Mutfak verileri çekilemedi.' }); }
};

// YENİ 2: Bir masanın tüm açık adisyonunu (Borcunu ve Yemeklerini) hesaplayan fonksiyon
exports.getTableBill = async (req, res) => {
  const { companyId } = req.user;
  const { table_no } = req.params;

  try {
    const result = await db.query("SELECT * FROM orders WHERE company_id = $1 AND table_no = $2 AND status != 'closed'", [companyId, table_no]);
    const orders = result.rows;

    let total_amount = 0;
    let paid_amount = 0;
    let items = [];

    for (let order of orders) {
      total_amount += parseFloat(order.total_amount || 0);
      paid_amount += parseFloat(order.paid_amount || 0);

      const itemsRes = await db.query("SELECT oi.quantity, p.name, p.price FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1", [order.id]);
      items = items.concat(itemsRes.rows);
    }

    res.json({
      table_no,
      total_amount,
      paid_amount,
      remaining_debt: total_amount - paid_amount,
      items
    });
  } catch (err) { res.status(500).json({ error: 'Adisyon çekilemedi.' }); }
};

// YENİ 3: Masadan Kısmi veya Tam Ödeme (Nakit/Kart) Alma Fonksiyonu
exports.takePayment = async (req, res) => {
  const { companyId } = req.user;
  const { table_no } = req.params;
  const { amount, method } = req.body; 
  const io = req.app.get('io');

  try {
    const result = await db.query("SELECT * FROM orders WHERE company_id = $1 AND table_no = $2 AND status != 'closed' ORDER BY id ASC", [companyId, table_no]);
    const orders = result.rows;

    if (orders.length === 0) return res.status(400).json({ error: 'Bu masada açık hesap yok.' });

    let paymentLeft = parseFloat(amount);

    for (let order of orders) {
      if (paymentLeft <= 0) break;
      let orderDebt = parseFloat(order.total_amount) - parseFloat(order.paid_amount || 0);
      
      if (orderDebt > 0) {
        let payForThis = Math.min(orderDebt, paymentLeft);
        let newPaidAmount = parseFloat(order.paid_amount || 0) + payForThis;
        
        await db.query("UPDATE orders SET paid_amount = $1 WHERE id = $2", [newPaidAmount, order.id]);
        paymentLeft -= payForThis;
      }
    }

    // Masanın kalan borcunu kontrol et, bittiyse masayı kapat!
    const checkResult = await db.query("SELECT SUM(total_amount) as tot, SUM(paid_amount) as pd FROM orders WHERE company_id = $1 AND table_no = $2 AND status != 'closed'", [companyId, table_no]);
    const total = parseFloat(checkResult.rows[0].tot || 0);
    const paid = parseFloat(checkResult.rows[0].pd || 0);
    
    if (total <= paid) {
      await db.query("UPDATE orders SET status = 'closed' WHERE company_id = $1 AND table_no = $2 AND status != 'closed'", [companyId, table_no]);
      io.emit('table_closed', { table_no }); // Garson ekranını uyaracak
    }

    res.json({ message: `${method} ile ${amount} ₺ ödeme alındı!`, remaining: total - paid });
  } catch (err) { res.status(500).json({ error: 'Ödeme alınamadı.' }); }
};