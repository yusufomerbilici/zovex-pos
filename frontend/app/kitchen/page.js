'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import io from 'socket.io-client';
import axios from 'axios';

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return `${diff}sn`;
  if (diff < 3600) return `${Math.floor(diff / 60)}dk`;
  return `${Math.floor(diff / 3600)}sa`;
}

function urgencyColor(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000 / 60);
  if (diff >= 15) return 'text-red-600';
  if (diff >= 8) return 'text-yellow-600';
  return 'text-emerald-600';
}

export default function KitchenScreen() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [expandedNotes, setExpandedNotes] = useState({});
  const [completedItems, setCompletedItems] = useState({});
  const [now, setNow] = useState(Date.now());
  const router = useRouter();

  // Her dakika yenile — süre sayacı güncel kalsın
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token) {
      router.push('/login');
      return;
    }
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== 'kitchen') { router.push('/login'); return; }
    setUser(parsedUser);

    // YENİ: Sayfa ilk açıldığında veya F5 atıldığında veritabanından siparişleri çek!
    const fetchKitchenOrders = async () => {
      try {
        const res = await axios.get('http://localhost:5001/api/orders/kitchen', { 
          headers: { 'auth-token': token } 
        });
        setOrders(res.data);
      } catch (err) { console.error('Siparişler çekilemedi', err); }
    };
    fetchKitchenOrders();

    // Sipariş geldiğinde çalan zil sesi
    const playOrderSound = () => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        // Üç notalık ding-dong-ding
        const notes = [659, 523, 784];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain); gain.connect(ctx.destination);
          osc.frequency.value = freq;
          const start = ctx.currentTime + i * 0.15;
          gain.gain.setValueAtTime(0.3, start);
          gain.gain.exponentialRampToValueAtTime(0.01, start + 0.3);
          osc.start(start); osc.stop(start + 0.3);
        });
      } catch (e) { console.log('Ses çalınamadı:', e); }
    };

    const socket = io('http://localhost:5001');
    socket.on('new_order', (newOrder) => {
      setOrders((prev) => [...prev, newOrder]);
      playOrderSound();
    });
    return () => socket.disconnect();
  }, [router]);

  const markAsReady = async (orderId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5001/api/orders/${orderId}/ready`, {}, { headers: { 'auth-token': token } });
      setOrders(orders.filter((o) => o.id !== orderId));
    } catch (err) { alert('Sipariş güncellenirken hata oluştu!'); }
  };

  // YENİ: TEK TIKLA 1 ADET GÖNDEREN HIZLI FONKSİYON
  const sendOneItem = async (orderId, itemIndex, itemName, e) => {
    e.stopPropagation(); 
    
    try {
      const token = localStorage.getItem('token');
      // Arka planda garsona 1 adet gönderildiğini bildiriyoruz
      await axios.post(`http://localhost:5001/api/orders/${orderId}/partial`, 
        { itemName, quantity: 1 }, 
        { headers: { 'auth-token': token } }
      );

      // EKRANDAKİ ADEDİ 1 DÜŞÜRÜYORUZ! (Soru sormadan, pop-up çıkarmadan)
      setOrders(prevOrders => prevOrders.map(order => {
        if (order.id === orderId) {
          const updatedItems = [...order.items];
          updatedItems[itemIndex] = { 
            ...updatedItems[itemIndex], 
            quantity: updatedItems[itemIndex].quantity - 1 
          };
          return { ...order, items: updatedItems };
        }
        return order;
      }));

    } catch (err) { 
      console.error(err);
      alert('Bildirim gönderilemedi!'); 
    }
  };

  const toggleNote = (orderId, itemIndex, e) => {
    e.stopPropagation(); 
    setExpandedNotes((prev) => ({ ...prev, [`${orderId}-${itemIndex}`]: !prev[`${orderId}-${itemIndex}`] }));
  };

  const toggleItemReady = (orderId, itemIndex) => {
    setCompletedItems((prev) => ({ ...prev, [`${orderId}-${itemIndex}`]: !prev[`${orderId}-${itemIndex}`] }));
  };

  if (!user) return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 mb-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <img src="/images/logo.png" alt="Zovex" className="w-10 h-10 rounded-xl"
            onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.nextElementSibling.style.display='flex'; }}/>
          <div className="w-10 h-10 bg-zinc-900 rounded-xl items-center justify-center text-white text-lg" style={{display:'none'}}>👨‍🍳</div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">Mutfak Ekranı</h1>
            {orders.length > 0
              ? <p className="text-zinc-900 text-xs mt-0.5 font-medium"><span className="font-bold">{orders.length}</span> sipariş bekliyor</p>
              : <p className="text-emerald-600 text-xs mt-0.5 font-medium">✅ Tüm siparişler tamamlandı</p>
            }
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-500 text-sm hidden sm:block">Hoş geldin, <b className="text-slate-900">{user?.username}</b></span>
          <button onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('user'); router.push('/login'); }}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-600 border border-red-500/20 px-3 py-1.5 rounded-lg transition text-sm font-medium">Çıkış Yap</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {orders.map((order, orderIndex) => {
          const allItemsReady = order.items && order.items.every((_, i) => completedItems[`${order.id}-${i}`]);

          return (
            <div key={orderIndex} className={`bg-white border-2 rounded-xl p-4 flex flex-col shadow-sm transition-all ${allItemsReady ? 'border-emerald-500/60' : 'border-zinc-300'}`}>
              <div className="flex justify-between items-center border-b border-slate-200 pb-2 mb-3">
                <span className="text-xl font-bold text-slate-900">{order.table_no}</span>
                {order.created_at && (
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    urgencyColor(order.created_at) === 'text-red-600' ? 'bg-red-500/10 text-red-600' :
                    urgencyColor(order.created_at) === 'text-yellow-600' ? 'bg-yellow-500/10 text-yellow-600' :
                    'bg-emerald-500/10 text-emerald-600'}`}>
                    ⏱ {timeAgo(order.created_at)}
                  </span>
                )}
              </div>

              <div className="flex-1 mb-3">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm">
                  <ul className="space-y-1">
                    {order.items && order.items.map((item, i) => {
                      const isItemReady = completedItems[`${order.id}-${i}`];
                      return (
                        <li key={i} onClick={() => toggleItemReady(order.id, i)}
                          className={`flex flex-col border-b border-slate-200 pb-2 p-2 rounded-lg cursor-pointer last:border-0 ${isItemReady ? 'bg-emerald-500/10 opacity-60' : 'hover:bg-slate-100'}`}>
                          <div className="flex justify-between items-start">
                            <div className={`flex items-center gap-1 ${isItemReady ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                              <span className="font-bold text-base text-zinc-900">{item.quantity}x</span>
                              <span>{item.name}</span>
                            </div>
                            
                            <div className="flex items-center gap-1">
                              {isItemReady && <span className="text-emerald-600 text-base">✓</span>}
                              {item.quantity > 1 && !isItemReady && (
                                <button onClick={(e) => sendOneItem(order.id, i, item.name, e)}
                                  className="text-blue-600 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 px-2 py-0.5 rounded-lg text-xs font-bold transition active:scale-95">
                                  1 Gönder
                                </button>
                              )}
                              {item.note && <button onClick={(e) => toggleNote(order.id, i, e)} className="text-zinc-900 bg-zinc-900/10 border border-zinc-300 px-1.5 py-0.5 rounded text-xs">NOT</button>}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <button onClick={() => { if (!allItemsReady) return alert("Tüm yemekler bitmedi!"); markAsReady(order.id); }}
                className={`w-full font-bold py-2.5 rounded-xl text-sm transition ${allItemsReady ? 'bg-emerald-500/100 hover:bg-zinc-900 text-white shadow-sm' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}>
                {allItemsReady ? 'Siparişi Garsona Gönder ✅' : 'Tüm Ürünleri Hazırlayın ⏳'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}