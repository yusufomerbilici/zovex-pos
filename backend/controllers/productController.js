// controllers/productController.js
const db = require('../db');

exports.addProduct = async (req, res) => {
  // Kullanıcı giriş yapmış mı? (Middleware sayesinde req.user dolu gelir)
  const { companyId } = req.user; 
  const { name, price, category, description, image_url } = req.body;

  try {
    const result = await db.query(
      'INSERT INTO products (company_id, name, price, category, description, image_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [companyId, name, price, category, description || '', image_url]
    );

    res.status(201).json({
      message: 'Ürün başarıyla eklendi! 🥗',
      product: result.rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ürün eklenirken hata oluştu.' });
  }
};

exports.getProducts = async (req, res) => {
    const { companyId } = req.user;
    try {
        const result = await db.query('SELECT * FROM products WHERE company_id = $1 ORDER BY category, name', [companyId]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ürünler getirilemedi.' });
    }
};

exports.deleteProduct = async (req, res) => {
    const { companyId } = req.user;
    const { id } = req.params;
    try {
        const result = await db.query(
            'DELETE FROM products WHERE id = $1 AND company_id = $2 RETURNING *',
            [id, companyId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Ürün bulunamadı.' });
        res.json({ message: 'Ürün silindi.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ürün silinemedi.' });
    }
};

exports.updateProduct = async (req, res) => {
    const { companyId } = req.user;
    const { id } = req.params;
    const { name, price, category, image_url } = req.body;
    try {
        const { description } = req.body;
    const result = await db.query(
            'UPDATE products SET name=$1, price=$2, category=$3, image_url=$4, description=$5 WHERE id=$6 AND company_id=$7 RETURNING *',
            [name, price, category, image_url, description || '', id, companyId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Ürün bulunamadı.' });
        res.json({ message: 'Ürün güncellendi.', product: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ürün güncellenemedi.' });
    }
};