'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import io from 'socket.io-client';

export default function WaiterScreen() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [activeTables, setActiveTables] = useState([]);
  const [cart, setCart] = useState([]);
  const [tableNo, setTableNo] = useState('Masa 1');
  const [readyOrders, setReadyOrders] = useState([]);
  const [activeCategory, setActiveCategory] = useState('Tümü');

  // Ödeme ve Adisyon state'leri
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [billData, setBillData] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Kart');
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);

  // Fiş yazdırma
  const printReceipt = () => {
    if (!billData) return;
    const html = `
      <html><head><title>Fiş — ${billData.table_no}</title>
      <style>
        body { font-family: monospace; max-width: 300px; margin: 20px auto; padding: 10px; }
        h2 { text-align: center; margin: 5px 0; }
        .row { display: flex; justify-content: space-between; padding: 2px 0; }
        .line { border-top: 1px dashed #000; margin: 10px 0; }
        .total { font-size: 1.2em; font-weight: bold; }
        .center { text-align: center; }
      </style></head><body>
      <h2>🍽️ Zovex POS</h2>
      <p class="center">${billData.table_no}<br/>${new Date().toLocaleString('tr-TR')}</p>
      <div class="line"></div>
      ${billData.items.map(i => `<div class="row"><span>${i.quantity}x ${i.name}</span><span>${(i.price*i.quantity).toFixed(2)} ₺</span></div>`).join('')}
      <div class="line"></div>
      <div class="row"><span>Toplam:</span><span>${parseFloat(billData.total_amount).toFixed(2)} ₺</span></div>
      <div class="row"><span>Ödenen:</span><span>${parseFloat(billData.paid_amount).toFixed(2)} ₺</span></div>
      <div class="row total"><span>Kalan:</span><span>${parseFloat(billData.remaining_debt).toFixed(2)} ₺</span></div>
      <div class="line"></div>
      <p class="center">Bizi tercih ettiğiniz için<br/>teşekkür ederiz! 🙏</p>
      <script>window.print(); window.onafterprint = () => window.close();</script>
      </body></html>
    `;
    const w = window.open('', '_blank', 'width=400,height=600');
    w.document.write(html);
    w.document.close();
  };

  const router = useRouter();

  const fetchProducts = async (token) => {
    try {
      const res = await axios.get('http://localhost:5001/api/products', { headers: { 'auth-token': token } });
      setProducts(res.data);
    } catch (err) { console.error('Ürünler çekilemedi', err); }
  };

  const fetchActiveTables = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5001/api/orders/active-tables', { headers: { 'auth-token': token } });
      setActiveTables(res.data);
    } catch (err) { console.error('Masa durumu alınamadı', err); }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }

    const parsedUser = JSON.parse(localStorage.getItem('user'));
    if (parsedUser.role !== 'waiter') { router.push('/login'); return; }

    setUser(parsedUser);
    fetchProducts(token);
    fetchActiveTables();

    // Ses dosyası (ding) — base64 küçük zil sesi
    const playSound = () => {
      try {
        const audio = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=');
        // Fallback için Web Audio API ile bir bip oluştur
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start(); osc.stop(ctx.currentTime + 0.4);
      } catch (e) { console.log('Ses çalınamadı:', e); }
    };

    const socket = io('http://localhost:5001');
    socket.on('order_ready', (readyOrder) => {
      setReadyOrders((prev) => [...prev, readyOrder]);
      playSound();
    });
    socket.on('partial_ready', (partialOrder) => {
      setReadyOrders((prev) => [...prev, partialOrder]);
      playSound();
    });
    socket.on('connect_error', (err) => console.error('Socket connect_error:', err.message));
    
    // Masa tamamen kapandığında garsonu haberdar et
    socket.on('table_closed', (data) => {
      if(data.table_no === tableNo) {
        setCart([]);
      }
      fetchActiveTables(); // Masa durumunu güncelle
    });

    return () => socket.disconnect();
  }, [router, tableNo]);

  const addToCart = (product) => { 
    setCart((prev) => {
      const exist = prev.find(i => i.product_id === product.id);
      if (exist) return prev.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { product_id: product.id, name: product.name, price: product.price, quantity: 1, note: '' }];
    });
  };

  const updateNote = (id, note) => setCart(prev => prev.map(i => i.product_id === id ? { ...i, note } : i));
  const clearCart = () => setCart([]);

  const increaseQty = (id) => setCart(prev => prev.map(i => i.product_id === id ? { ...i, quantity: i.quantity + 1 } : i));
  const decreaseQty = (id) => setCart(prev => {
    const item = prev.find(i => i.product_id === id);
    if (item.quantity <= 1) return prev.filter(i => i.product_id !== id);
    return prev.map(i => i.product_id === id ? { ...i, quantity: i.quantity - 1 } : i);
  });
  const removeFromCart = (id) => setCart(prev => prev.filter(i => i.product_id !== id));
  
  const submitOrder = async () => { 
    if (cart.length === 0) return;
    try {
      await axios.post('http://localhost:5001/api/orders', { table_no: tableNo, items: cart }, { headers: { 'auth-token': localStorage.getItem('token') } });
      alert('Sipariş İletildi!'); clearCart(); fetchActiveTables();
    } catch (err) { alert('Hata!'); }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  const dismissReadyOrder = (id) => setReadyOrders(prev => prev.filter(o => o.id !== id));
  const totalAmount = cart.reduce((tot, item) => tot + (item.price * item.quantity), 0);

  // YENİ: Masanın güncel adisyonunu backend'den çekip Modal'ı açan fonksiyon
  const openPaymentModal = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:5001/api/orders/table/${tableNo}`, { headers: { 'auth-token': token } });
      
      if(res.data.items.length === 0) {
        alert(`${tableNo} için açık bir hesap bulunmuyor.`);
        return;
      }

      setBillData(res.data);
      setPayAmount(res.data.remaining_debt.toString()); // Varsayılan olarak kalan tüm borcu yaz
      setIsPaymentModalOpen(true);
    } catch (err) {
      alert('Adisyon çekilemedi veya bu masada sipariş yok!');
    }
  };

  // YENİ: Ödemeyi backend'e ileten fonksiyon
  const handlePayment = async () => {
    const amountToPay = parseFloat(payAmount);
    if (!amountToPay || amountToPay <= 0) return alert('Lütfen geçerli bir tutar girin.');
    if (amountToPay > billData.remaining_debt) return alert('Kalan borçtan fazla ödeme alamazsınız!');

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`http://localhost:5001/api/orders/table/${tableNo}/pay`, {
        amount: amountToPay,
        method: payMethod
      }, { headers: { 'auth-token': token } });

      if(res.data.remaining <= 0) {
        alert(`✅ ${tableNo} Hesabı Tamamen Kapatıldı!`);
        setIsPaymentModalOpen(false);
        setBillData(null);
        fetchActiveTables(); // Masa boş olarak işaretle
      } else {
        alert(`💸 Ödeme alındı! Kalan Borç: ${res.data.remaining} ₺`);
        openPaymentModal(); // Güncel borcu görmek için adisyonu tekrar çek
      }
    } catch (err) {
      alert('Ödeme alınırken hata oluştu.');
    }
  };

  if (!user) return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-slate-50 p-4 relative">

      {/* ÖDEME MODALI */}
      {isPaymentModalOpen && billData && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">🧾 {billData.table_no} Adisyonu</h2>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-slate-400 hover:text-red-600 text-2xl font-bold leading-none">&times;</button>
            </div>
            <div className="p-5 flex-1 overflow-y-auto">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Sipariş Geçmişi</p>
              <ul className="space-y-1.5 mb-5 border border-slate-200 rounded-xl p-3 bg-slate-50">
                {billData.items.map((item, i) => (
                  <li key={i} className="flex justify-between border-b border-slate-200 pb-1.5 last:border-0 last:pb-0 text-sm">
                    <span className="text-slate-800"><span className="text-blue-600 font-bold">{item.quantity}x</span> {item.name}</span>
                    <span className="text-slate-700 font-medium">{(item.price * item.quantity).toFixed(2)} ₺</span>
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-3 gap-3 mb-5 text-center">
                <div className="bg-slate-100 rounded-xl p-3">
                  <p className="text-slate-400 text-xs mb-1">Toplam</p>
                  <p className="text-lg font-bold text-slate-900">{parseFloat(billData.total_amount).toFixed(2)} ₺</p>
                </div>
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
                  <p className="text-emerald-600 text-xs mb-1">Ödenen</p>
                  <p className="text-lg font-bold text-emerald-600">{parseFloat(billData.paid_amount).toFixed(2)} ₺</p>
                </div>
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3">
                  <p className="text-red-600 text-xs mb-1">Kalan</p>
                  <p className="text-lg font-bold text-red-600">{parseFloat(billData.remaining_debt).toFixed(2)} ₺</p>
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
                <p className="font-semibold text-slate-800 mb-3">Ödeme Al</p>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-xs text-slate-500 block mb-1">Tutar (₺)</label>
                    <input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-slate-900 font-bold text-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-100 bg-white"/>
                  </div>
                  <div className="flex-1">
                    <label className="text-xs text-slate-500 block mb-1">Yöntem</label>
                    <div className="flex gap-2">
                      <button onClick={() => setPayMethod('Kart')} className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition ${payMethod==='Kart' ? 'bg-zinc-900 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`}>💳 Kart</button>
                      <button onClick={() => setPayMethod('Nakit')} className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition ${payMethod==='Nakit' ? 'bg-zinc-900 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`}>💵 Nakit</button>
                    </div>
                  </div>
                </div>
                <button onClick={handlePayment} className="w-full bg-zinc-900/100 hover:bg-zinc-800 text-white font-bold py-3.5 rounded-xl mt-4 shadow-sm transition">
                  {payAmount} ₺ Ödemeyi Tamamla
                </button>
                <button onClick={printReceipt} className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium py-2 rounded-xl mt-2 text-sm border border-slate-200 transition">
                  🖨️ Fiş Yazdır
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR MENÜ MODALI — tek QR */}
      {isQrOpen && (() => {
        const menuUrl = `http://172.20.10.2:3000/menu?company=${user?.companyId}`;
        const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(menuUrl)}&size=320&dark=1e293b&light=ffffff&margin=2`;
        return (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl">
              <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-900">📱 Müşteri QR Menüsü</h2>
                <button onClick={() => setIsQrOpen(false)} className="text-slate-400 hover:text-red-600 text-2xl font-bold leading-none">&times;</button>
              </div>
              <div className="p-6 text-center">
                <p className="text-slate-500 text-sm mb-4">Müşteri bunu okutarak menüyü görüntüler.</p>
                <div className="inline-block bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4">
                  <img src={qrUrl} alt="QR Menü" className="w-60 h-60 mx-auto"/>
                </div>
                <a href={menuUrl} target="_blank" rel="noopener noreferrer"
                  className="block bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-bold py-2.5 rounded-lg transition">
                  🔗 Menüyü Aç
                </a>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MASA HARİTASI MODALI */}
      {isMapOpen && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-xl">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">🗺️ Masa Haritası</h2>
              <button onClick={() => setIsMapOpen(false)} className="text-slate-400 hover:text-red-600 text-2xl font-bold leading-none">&times;</button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {[...Array(10)].map((_, i) => {
                  const t = `Masa ${i + 1}`;
                  const dolu = activeTables.includes(t);
                  const selected = tableNo === t;
                  return (
                    <button key={i} onClick={() => { setTableNo(t); setIsMapOpen(false); }}
                      className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center font-bold transition active:scale-95 ${
                        selected ? 'border-blue-500 ring-2 ring-blue-100' : ''
                      } ${
                        dolu
                          ? 'bg-red-500/10 border-red-500/40 text-red-600 hover:bg-red-500/20'
                          : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/20'
                      }`}>
                      <span className="text-3xl mb-1">{dolu ? '🔴' : '🟢'}</span>
                      <span className="text-sm">{t}</span>
                      <span className="text-xs font-normal mt-0.5 opacity-70">{dolu ? 'Dolu' : 'Boş'}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 flex justify-between text-sm">
                <span className="text-slate-500">🟢 {10 - activeTables.length} boş masa</span>
                <span className="text-slate-500">🔴 {activeTables.length} dolu masa</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-200 bg-white rounded-xl px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <img src="/images/logo.png" alt="Zovex" className="w-10 h-10 rounded-xl"
            onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.nextElementSibling.style.display='flex'; }}/>
          <div className="w-10 h-10 bg-zinc-900 rounded-xl items-center justify-center text-white text-lg" style={{display:'none'}}>🧑‍💼</div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Garson Paneli</h1>
            <p className="text-xs text-slate-400">Zovex POS</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setIsMapOpen(true)} className="bg-blue-500/10 hover:bg-blue-50020 text-blue-600 border border-blue-500/30 px-3 py-1.5 rounded-lg transition text-sm font-medium">
            🗺️ Masa Haritası
          </button>
          <button onClick={() => setIsQrOpen(true)} className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 px-3 py-1.5 rounded-lg transition text-sm font-medium">
            📱 QR Menü
          </button>
          <div className="flex items-center gap-2">
            <select value={tableNo} onChange={(e) => setTableNo(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 font-bold text-sm bg-white focus:outline-none focus:border-blue-500">
              {[...Array(10)].map((_, i) => {
                const t = `Masa ${i + 1}`;
                const dolu = activeTables.includes(t);
                return <option key={i} value={t}>{dolu ? `🔴 ${t}` : `🟢 ${t}`}</option>;
              })}
            </select>
          </div>
          <span className="text-slate-500 text-sm hidden md:block">Hoş geldin, <b className="text-slate-900">{user?.username}</b></span>
          <button onClick={handleLogout} className="bg-red-500/10 hover:bg-red-500/20 text-red-600 border border-red-500/30 px-3 py-1.5 rounded-lg transition text-sm font-medium">Çıkış</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">

        {/* MENÜ */}
        <div className="lg:col-span-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col h-[78vh]">
          <div className="flex gap-2 mb-3 flex-wrap">
            {['Tümü', ...new Set(products.map(p => p.category))].map(cat => (
              <button key={cat} onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${activeCategory === cat ? 'bg-zinc-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                {cat}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {products
                .filter(p => activeCategory === 'Tümü' || p.category === activeCategory)
                .map((p) => (
                  <button key={p.id} onClick={() => addToCart(p)}
                    className="bg-slate-50 hover:bg-blue-50010 hover:border-blue-500/40 active:scale-95 transition border border-slate-200 p-3 rounded-xl flex flex-col items-center min-h-[85px]">
                    <span className="font-semibold text-sm text-slate-900 mb-1 text-center leading-tight">{p.name}</span>
                    {p.category && <span className="text-xs text-slate-400 mb-1">{p.category}</span>}
                    <span className="text-emerald-600 font-bold text-sm mt-auto">{parseFloat(p.price).toFixed(2)} ₺</span>
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* ADİSYON */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col h-[78vh]">
          <h2 className="text-base font-semibold text-slate-800 mb-3 pb-2 border-b border-slate-200">Adisyon — {tableNo}</h2>
          <div className="flex-1 overflow-y-auto space-y-2">
            {cart.map((item, i) => (
              <div key={i} className="flex flex-col bg-slate-50 border border-slate-200 p-3 rounded-lg text-sm">
                <div className="flex justify-between items-start gap-2">
                  <span className="font-semibold text-slate-900 flex-1 leading-tight">{item.name}</span>
                  <span className="font-bold text-emerald-600 whitespace-nowrap">{(item.price * item.quantity).toFixed(2)} ₺</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1">
                    <button onClick={() => decreaseQty(item.product_id)} className="w-6 h-6 bg-slate-200 hover:bg-red-500/20 hover:text-red-600 rounded font-bold text-xs transition text-slate-800">−</button>
                    <span className="w-6 text-center font-bold text-slate-800">{item.quantity}</span>
                    <button onClick={() => increaseQty(item.product_id)} className="w-6 h-6 bg-slate-200 hover:bg-blue-50020 hover:text-blue-600 rounded font-bold text-xs transition text-slate-800">+</button>
                  </div>
                  <button onClick={() => removeFromCart(item.product_id)} className="text-red-600 hover:text-red-600 text-xs px-2 py-0.5 bg-red-500/10 rounded transition">sil</button>
                </div>
                <input type="text" placeholder="Not ekle..." value={item.note} onChange={(e) => updateNote(item.product_id, e.target.value)}
                  className="mt-2 bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500/40" />
              </div>
            ))}
          </div>
          {cart.length > 0 && (
            <div className="mt-3 flex justify-between items-center bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
              <span className="text-slate-700 text-sm font-medium">Toplam</span>
              <span className="text-emerald-600 font-bold text-lg">{totalAmount.toFixed(2)} ₺</span>
            </div>
          )}
          <div className="mt-2 flex flex-col gap-2">
            <button onClick={submitOrder} className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-2.5 rounded-xl transition shadow-sm">Mutfağa Gönder 👨‍🍳</button>
            <button onClick={openPaymentModal} className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-2.5 rounded-xl transition shadow-sm">Adisyon & Ödeme Al 💳</button>
          </div>
        </div>

        {/* SERVİS BEKLEYENLER */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col h-[78vh]">
          <h2 className="text-base font-semibold text-slate-800 pb-2 border-b border-slate-200 mb-3">Servis Bekleyenler 🛎️</h2>
          <div className="flex-1 overflow-y-auto space-y-2">
            {readyOrders.length === 0
              ? <p className="text-slate-400 text-center mt-10 text-sm">Hazır sipariş yok.</p>
              : readyOrders.map((order, i) => (
                <div key={i} className={`border p-3 rounded-xl flex flex-col gap-2 ${order.isPartial ? 'bg-blue-500/10 border-blue-500/30' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                  <div className={`flex items-center gap-2 ${order.isPartial ? 'text-blue-600' : 'text-emerald-600'}`}>
                    <span className="text-xl">{order.isPartial ? '🏃' : '🔔'}</span>
                    <span className="font-bold text-sm">
                      {order.isPartial ? `${order.table_no} — ${order.quantity}x ${order.itemName}` : `${order.table_no} Tümü Hazır!`}
                    </span>
                  </div>
                  <button onClick={() => dismissReadyOrder(order.id)}
                    className={`${order.isPartial ? 'bg-zinc-900 hover:bg-zinc-800' : 'bg-zinc-900 hover:bg-zinc-800'} text-white py-1.5 rounded-lg font-bold text-sm transition`}>
                    Teslim Ettim ✅
                  </button>
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </div>
  );
}
