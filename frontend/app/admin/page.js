'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import io from 'socket.io-client';

const API = 'http://localhost:5001';

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [products, setProducts] = useState([]);
  const [staff, setStaff] = useState([]);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [dailyReport, setDailyReport] = useState([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Ana Yemek');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [editProduct, setEditProduct] = useState(null);
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState('waiter');
  // Şifre değiştirme
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPw2, setNewPw2] = useState('');
  const [pwMsg, setPwMsg] = useState(null);
  const router = useRouter();

  const token = () => localStorage.getItem('token');
  const headers = () => ({ 'auth-token': token() });

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API}/api/products`, { headers: headers() });
      setProducts(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchStaff = async () => {
    try {
      const res = await axios.get(`${API}/api/auth/staff`, { headers: headers() });
      setStaff(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API}/api/orders/stats`, { headers: headers() });
      setStats(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API}/api/orders/history`, { headers: headers() });
      setHistory(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchDailyReport = async () => {
    try {
      const res = await axios.get(`${API}/api/orders/daily-report`, { headers: headers() });
      setDailyReport(res.data);
    } catch (err) { console.error(err); }
  };

  const refreshAll = () => { fetchStats(); fetchHistory(); fetchDailyReport(); };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw !== newPw2) { setPwMsg({ type: 'error', text: 'Yeni şifreler eşleşmiyor.' }); return; }
    if (newPw.length < 4) { setPwMsg({ type: 'error', text: 'Şifre en az 4 karakter olmalı.' }); return; }
    try {
      await axios.post(`${API}/api/auth/change-password`, { currentPassword: currentPw, newPassword: newPw }, { headers: headers() });
      setPwMsg({ type: 'success', text: 'Şifre başarıyla güncellendi!' });
      setCurrentPw(''); setNewPw(''); setNewPw2('');
    } catch (err) {
      setPwMsg({ type: 'error', text: err.response?.data?.error || 'Hata oluştu.' });
    }
  };

  useEffect(() => {
    const t = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!t) { router.push('/login'); return; }
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== 'admin') { router.push('/login'); return; }
    setUser(parsedUser);
    fetchProducts();
    fetchStaff();
    fetchStats();
    fetchHistory();
    fetchDailyReport();

    // Socket: anlık güncelleme
    const socket = io(API);
    socket.on('new_order', refreshAll);
    socket.on('table_closed', refreshAll);
    socket.on('order_ready', refreshAll);
    return () => socket.disconnect();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token'); localStorage.removeItem('user'); router.push('/login');
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/api/products`, { name, price: parseFloat(price), category, description, image_url: imageUrl || '' }, { headers: headers() });
      setName(''); setPrice(''); setImageUrl(''); setDescription('');
      fetchProducts();
    } catch (err) { alert('Ürün eklenirken hata oluştu.'); }
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
    try { await axios.delete(`${API}/api/products/${id}`, { headers: headers() }); fetchProducts(); }
    catch (err) { alert('Ürün silinemedi.'); }
  };

  const handleEditSave = async () => {
    try {
      await axios.put(`${API}/api/products/${editProduct.id}`, { name: editProduct.name, price: parseFloat(editProduct.price), category: editProduct.category, description: editProduct.description || '', image_url: editProduct.image_url || '' }, { headers: headers() });
      setEditProduct(null); fetchProducts();
    } catch (err) { alert('Güncelleme başarısız.'); }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/api/auth/staff`, { username: staffUsername, password: staffPassword, role: staffRole }, { headers: headers() });
      setStaffUsername(''); setStaffPassword(''); fetchStaff();
    } catch (err) { alert(err.response?.data?.error || 'Personel eklenemedi.'); }
  };

  const handleDeleteStaff = async (id) => {
    if (!confirm('Bu personeli silmek istediğinize emin misiniz?')) return;
    try { await axios.delete(`${API}/api/auth/staff/${id}`, { headers: headers() }); fetchStaff(); }
    catch (err) { alert('Personel silinemedi.'); }
  };

  const roleLabel = (role) => {
    if (role === 'admin') return { label: 'Müdür', cls: 'bg-purple-500/15 text-purple-600 border border-purple-500/20' };
    if (role === 'waiter') return { label: 'Garson', cls: 'bg-blue-500/15 text-blue-600 border border-blue-500/20' };
    if (role === 'kitchen') return { label: 'Mutfak', cls: 'bg-zinc-900/15 text-zinc-900 border border-zinc-300' };
    return { label: role, cls: 'bg-slate-200 text-slate-700' };
  };

  const categories = ['Ana Yemek', 'Başlangıç', 'Tatlı', 'İçecek', 'Ara Sıcak', 'Salata'];

  if (!user) return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Düzenleme Modalı */}
      {editProduct && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-200">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Ürünü Düzenle</h2>
            <div className="space-y-3">
              {[['Ürün Adı','text','name','Adana Kebap'],['Fiyat (₺)','number','price','150.00'],['Açıklama','text','description','İçerik...'],['Resim URL','text','image_url','https://...']].map(([label, type, key, ph]) => (
                <div key={key}>
                  <label className="text-sm font-medium text-slate-700 block mb-1">{label}</label>
                  <input type={type} step={type==='number'?'0.01':undefined} value={editProduct[key]||''} onChange={e=>setEditProduct({...editProduct,[key]:e.target.value})}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200" placeholder={ph}/>
                </div>
              ))}
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Kategori</label>
                <select value={editProduct.category} onChange={e=>setEditProduct({...editProduct,category:e.target.value})}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500">
                  {categories.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={handleEditSave} className="flex-1 bg-zinc-900 hover:bg-zinc-800 text-white py-2 rounded-lg font-bold transition">Kaydet</button>
              <button onClick={()=>setEditProduct(null)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 py-2 rounded-lg transition">İptal</button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <img src="/images/logo.png" alt="Zovex" className="w-10 h-10 rounded-xl"
              onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.nextElementSibling.style.display='flex'; }}/>
            <div className="w-10 h-10 bg-zinc-900 rounded-xl items-center justify-center text-white text-lg" style={{display:'none'}}>🍽️</div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 leading-tight">Zovex POS</h1>
              <p className="text-xs text-slate-400">Yönetim Paneli</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-slate-500 text-sm">Hoş geldin, <b className="text-slate-900">{user.username}</b></span>
            <button onClick={handleLogout} className="bg-red-500/10 hover:bg-red-500/20 text-red-600 border border-red-500/20 px-4 py-2 rounded-lg transition text-sm font-medium">Çıkış Yap</button>
          </div>
        </div>

        {/* Sekmeler */}
        <div className="flex gap-2 mb-6">
          {[['dashboard','📊 Dashboard'],['menu','🍽️ Menü'],['staff','👥 Personel'],['reports','📈 Raporlar'],['history','📋 Geçmiş'],['qr','📱 QR Menü'],['settings','⚙️ Ayarlar']].map(([key,label])=>(
            <button key={key} onClick={()=>setActiveTab(key)}
              className={`px-5 py-2 rounded-lg font-medium text-sm transition ${activeTab===key ? 'bg-zinc-900 text-white shadow-sm' : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-100 hover:text-zinc-900'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Stat kartları */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: 'Bugünkü Ciro', value: `${(stats?.revenue || 0).toFixed(2)} ₺`, icon: '💰', color: 'bg-emerald-50010 border-emerald-500/20 text-emerald-600' },
                { label: 'Bugün Sipariş', value: stats?.order_count || 0, icon: '🧾', color: 'bg-blue-50010 border-blue-500/20 text-blue-600' },
                { label: 'Açık Masa', value: stats?.open_tables || 0, icon: '🪑', color: 'bg-zinc-90010 border-zinc-300 text-zinc-900' },
                { label: 'Mutfakta Bekleyen', value: stats?.pending_orders || 0, icon: '👨‍🍳', color: 'bg-red-50010 border-red-500/20 text-red-700' },
                { label: 'En Çok Satan', value: stats?.top_product || '-', icon: '⭐', color: 'bg-purple-50010 border-purple-500/20 text-purple-600' },
              ].map((s, i) => (
                <div key={i} className={`${s.color} border rounded-xl p-4 flex flex-col gap-1`}>
                  <span className="text-2xl">{s.icon}</span>
                  <p className="text-xs font-medium opacity-70">{s.label}</p>
                  <p className="text-xl font-bold leading-tight">{s.value}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button onClick={() => { fetchStats(); fetchHistory(); }}
                className="bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm px-4 py-2 rounded-lg transition shadow-sm">
                🔄 Yenile
              </button>
            </div>
            {/* Son 5 sipariş önizleme */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h3 className="font-semibold text-slate-800 mb-3">Son Kapatılan Siparişler</h3>
              {history.length === 0
                ? <p className="text-slate-400 text-sm">Henüz kapatılmış sipariş yok.</p>
                : <div className="space-y-2">
                    {history.slice(0, 5).map(o => (
                      <div key={o.id} className="flex justify-between items-center text-sm border-b border-slate-200 pb-2 last:border-0">
                        <span className="text-slate-800 font-medium">{o.table_no}</span>
                        <span className="text-slate-400 text-xs">{new Date(o.created_at).toLocaleString('tr-TR')}</span>
                        <span className="text-emerald-600 font-bold">{parseFloat(o.total_amount).toFixed(2)} ₺</span>
                      </div>
                    ))}
                  </div>
              }
            </div>
          </div>
        )}

        {/* MENÜ YÖNETİMİ */}
        {activeTab === 'menu' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
              <h2 className="text-base font-semibold text-slate-900 mb-4 pb-3 border-b border-slate-200">Yeni Ürün Ekle</h2>
              <form onSubmit={handleAddProduct} className="space-y-3">
                {[['Ürün Adı','text',name,setName,'Adana Kebap'],['Fiyat (₺)','number',price,setPrice,'150.00'],['Açıklama (Opsiyonel)','text',description,setDescription,'İçerik, tarif...'],['Resim URL (Opsiyonel)','text',imageUrl,setImageUrl,'https://...']].map(([label,type,val,setter,ph])=>(
                  <div key={label}>
                    <label className="text-xs font-medium text-slate-500 block mb-1">{label}</label>
                    <input type={type} step={type==='number'?'0.01':undefined} value={val} onChange={e=>setter(e.target.value)} required={label.includes('Opsiyonel')?false:true}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200" placeholder={ph}/>
                  </div>
                ))}
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Kategori</label>
                  <select value={category} onChange={e=>setCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500">
                    {categories.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <button type="submit" className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-2.5 rounded-lg transition text-sm shadow-sm">+ Menüye Ekle</button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">Mevcut Menü</h2>
                <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-full">{products.length} ürün</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {products.map(p => (
                  <div key={p.id} className="border border-slate-200 p-4 rounded-xl flex justify-between items-center gap-2 hover:border-slate-300 transition">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{p.name}</p>
                      <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{p.category}</span>
                    </div>
                    <span className="text-emerald-600 font-bold whitespace-nowrap">{parseFloat(p.price).toFixed(2)} ₺</span>
                    <div className="flex gap-1">
                      <button onClick={()=>setEditProduct({...p})} className="p-1.5 hover:bg-blue-50010 text-blue-500 rounded-lg transition">✏️</button>
                      <button onClick={()=>handleDeleteProduct(p.id)} className="p-1.5 hover:bg-red-50010 text-red-600 rounded-lg transition">🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PERSONEL YÖNETİMİ */}
        {activeTab === 'staff' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
              <h2 className="text-base font-semibold text-slate-900 mb-4 pb-3 border-b border-slate-200">Yeni Personel Ekle</h2>
              <form onSubmit={handleAddStaff} className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Kullanıcı Adı</label>
                  <input type="text" value={staffUsername} onChange={e=>setStaffUsername(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500" placeholder="garson1"/>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Şifre</label>
                  <input type="password" value={staffPassword} onChange={e=>setStaffPassword(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500" placeholder="••••••"/>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Rol</label>
                  <select value={staffRole} onChange={e=>setStaffRole(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500">
                    <option value="waiter">Garson</option>
                    <option value="kitchen">Mutfak</option>
                  </select>
                </div>
                <button type="submit" className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-2.5 rounded-lg transition text-sm">+ Personel Ekle</button>
              </form>
            </div>
            <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">Personel Listesi</h2>
                <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-full">{staff.length} kişi</span>
              </div>
              <div className="space-y-2">
                {staff.map(s => {
                  const { label, cls } = roleLabel(s.role);
                  return (
                    <div key={s.id} className="border border-slate-200 p-4 rounded-xl flex justify-between items-center hover:border-slate-300 transition">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-700">{s.username[0].toUpperCase()}</div>
                        <div>
                          <p className="font-semibold text-slate-900">{s.username}</p>
                          <p className="text-xs text-slate-400">{new Date(s.created_at).toLocaleDateString('tr-TR')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`${cls} text-xs px-2.5 py-1 rounded-full font-medium`}>{label}</span>
                        {s.role !== 'admin' && <button onClick={()=>handleDeleteStaff(s.id)} className="p-1.5 hover:bg-red-50010 text-red-600 rounded-lg transition">🗑️</button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* RAPORLAR — günlük */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="font-semibold text-slate-900">📈 Günlük Rapor</h2>
                <p className="text-xs text-slate-400 mt-0.5">Son 60 gün — gün gün ciro ve sipariş analizi · canlı olarak güncellenir</p>
              </div>

              {dailyReport.length === 0
                ? <p className="text-slate-400 text-sm text-center py-10">Henüz veri yok.</p>
                : <>
                    {/* Özet */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-5 bg-slate-100 border-b border-slate-200">
                      <div>
                        <p className="text-xs text-slate-500 font-medium">Toplam Gün</p>
                        <p className="text-xl font-bold text-slate-900">{dailyReport.length}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 font-medium">Toplam Ciro</p>
                        <p className="text-xl font-bold text-emerald-600">{dailyReport.reduce((s,d)=>s+d.revenue,0).toFixed(2)} ₺</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 font-medium">Toplam Sipariş</p>
                        <p className="text-xl font-bold text-blue-600">{dailyReport.reduce((s,d)=>s+d.order_count,0)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 font-medium">Ortalama Günlük</p>
                        <p className="text-xl font-bold text-purple-600">{(dailyReport.reduce((s,d)=>s+d.revenue,0) / dailyReport.length).toFixed(2)} ₺</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-white text-slate-700 text-xs uppercase">
                          <tr>
                            <th className="text-left px-5 py-3 font-medium">Tarih</th>
                            <th className="text-left px-5 py-3 font-medium">Gün</th>
                            <th className="text-center px-5 py-3 font-medium">Sipariş</th>
                            <th className="text-center px-5 py-3 font-medium">Masa</th>
                            <th className="text-left px-5 py-3 font-medium">En Çok Satan</th>
                            <th className="text-right px-5 py-3 font-medium">Ciro</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dailyReport.map(d => {
                            // d.day "YYYY-MM-DD" — timezone sorunlarını engellemek için manuel parse
                            const [y, m, dd] = d.day.split('-').map(Number);
                            const date = new Date(y, m - 1, dd);
                            const dayName = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'][date.getDay()];
                            const dateStr = `${String(dd).padStart(2,'0')}.${String(m).padStart(2,'0')}.${y}`;
                            const todayObj = new Date();
                            const todayStr = `${todayObj.getFullYear()}-${String(todayObj.getMonth()+1).padStart(2,'0')}-${String(todayObj.getDate()).padStart(2,'0')}`;
                            const isToday = d.day === todayStr;
                            return (
                              <tr key={d.day} className={`border-t border-slate-200 transition ${isToday ? 'bg-blue-50010' : 'hover:bg-slate-100'}`}>
                                <td className="px-5 py-3 text-slate-800 font-medium">
                                  {dateStr}
                                  {isToday && <span className="ml-2 text-xs bg-blue-50020 text-blue-600 px-2 py-0.5 rounded-full">bugün</span>}
                                </td>
                                <td className="px-5 py-3 text-slate-500 text-xs">{dayName}</td>
                                <td className="px-5 py-3 text-center text-slate-800">{d.order_count}</td>
                                <td className="px-5 py-3 text-center text-slate-800">{d.table_count}</td>
                                <td className="px-5 py-3 text-slate-700 text-xs">{d.top_product}</td>
                                <td className="px-5 py-3 text-right text-emerald-600 font-bold">{d.revenue.toFixed(2)} ₺</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
              }
            </div>
          </div>
        )}

        {/* GEÇMİŞ */}
        {activeTab === 'history' && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center">
              <h2 className="font-semibold text-slate-900">Kapatılmış Siparişler ({history.length})</h2>
              <button onClick={fetchHistory} className="text-xs bg-slate-100 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg transition">🔄 Yenile</button>
            </div>
            {history.length === 0
              ? <p className="text-slate-400 text-sm text-center py-10">Henüz kapatılmış sipariş bulunmuyor.</p>
              : <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                      <tr>
                        <th className="text-left px-5 py-3 font-medium">Sipariş No</th>
                        <th className="text-left px-5 py-3 font-medium">Masa</th>
                        <th className="text-left px-5 py-3 font-medium">Tarih</th>
                        <th className="text-right px-5 py-3 font-medium">Toplam</th>
                        <th className="text-right px-5 py-3 font-medium">Ödenen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map(o => (
                        <tr key={o.id} className="border-t border-slate-200 hover:bg-slate-100 transition">
                          <td className="px-5 py-3 text-slate-500">#{o.id}</td>
                          <td className="px-5 py-3 font-medium text-slate-900">{o.table_no}</td>
                          <td className="px-5 py-3 text-slate-500 text-xs">{new Date(o.created_at).toLocaleString('tr-TR')}</td>
                          <td className="px-5 py-3 text-right text-slate-900 font-medium">{parseFloat(o.total_amount).toFixed(2)} ₺</td>
                          <td className="px-5 py-3 text-right text-emerald-600 font-bold">{parseFloat(o.paid_amount).toFixed(2)} ₺</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
            }
          </div>
        )}

        {/* AYARLAR / ŞİFRE */}
        {activeTab === 'settings' && (
          <div className="max-w-md">
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
              <h2 className="font-semibold text-slate-900 mb-4 pb-3 border-b border-slate-200">🔐 Şifre Değiştir</h2>
              {pwMsg && (
                <div className={`mb-4 p-3 rounded-lg text-sm ${pwMsg.type === 'success' ? 'bg-emerald-50010 border border-emerald-500/20 text-emerald-600' : 'bg-red-50010 border border-red-500/20 text-red-600'}`}>
                  {pwMsg.text}
                </div>
              )}
              <form onSubmit={handleChangePassword} className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Mevcut Şifre</label>
                  <input type="password" value={currentPw} onChange={e=>setCurrentPw(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"/>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Yeni Şifre</label>
                  <input type="password" value={newPw} onChange={e=>setNewPw(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"/>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Yeni Şifre (Tekrar)</label>
                  <input type="password" value={newPw2} onChange={e=>setNewPw2(e.target.value)} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"/>
                </div>
                <button type="submit" className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-2.5 rounded-lg transition text-sm shadow-sm">
                  Şifremi Güncelle
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MÜŞTERİ MENÜSÜ / QR — tek QR */}
        {activeTab === 'qr' && (() => {
          const menuUrl = `http://172.20.10.2:3000/menu?company=${user?.companyId}`;
          const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(menuUrl)}&size=400&dark=1e293b&light=ffffff&margin=2`;
          return (
            <div className="max-w-xl mx-auto">
              <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm text-center">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">📱 Müşteri QR Menüsü</h2>
                <p className="text-slate-500 text-sm mb-6">Müşteriler bu QR'ı okutarak menüyü görüntüleyebilir.</p>
                <div className="inline-block bg-slate-100 border border-slate-200 rounded-2xl p-4 mb-6">
                  <img src={qrUrl} alt="QR Menü" className="w-72 h-72 mx-auto"/>
                </div>
                <div className="bg-slate-100 border border-slate-200 rounded-lg px-4 py-3 mb-4">
                  <p className="text-xs text-slate-400 font-medium uppercase mb-1">Menü Linki</p>
                  <p className="text-slate-800 text-sm font-mono break-all">{menuUrl}</p>
                </div>
                <div className="flex gap-3 justify-center">
                  <a href={menuUrl} target="_blank" rel="noopener noreferrer"
                    className="bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-bold px-5 py-2.5 rounded-lg transition shadow-sm">
                    🔗 Menüyü Aç
                  </a>
                  <button onClick={() => { navigator.clipboard.writeText(menuUrl); alert('Link kopyalandı!'); }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold px-5 py-2.5 rounded-lg transition border border-slate-200">
                    📋 Linki Kopyala
                  </button>
                  <a href={qrUrl} download="zovex-qr-menu.png"
                    className="bg-blue-50010 hover:bg-blue-100 text-blue-600 text-sm font-bold px-5 py-2.5 rounded-lg transition border border-blue-500/20">
                    ⬇️ QR İndir
                  </a>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
