'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import axios from 'axios';

const CATEGORY_ICONS = {
  'Ana Yemek': '🍽️',
  'Başlangıç': '🥣',
  'Tatlı': '🍮',
  'İçecek': '🥤',
  'Ara Sıcak': '🔥',
  'Salata': '🥗',
};

const PLACEHOLDER = 'https://placehold.co/400x240/f4f4f5/71717a?text=';

export default function CustomerMenuPage() {
  const searchParams = useSearchParams();
  const companyIdFromUrl = searchParams.get('company') || '1';
  const tableNoFromUrl = searchParams.get('table');

  const [company, setCompany] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [logoError, setLogoError] = useState(false);
  const categoryRefs = useRef({});

  const grouped = useMemo(() => {
    return products.reduce((acc, item) => {
      const key = item.category || 'Diğer';
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {});
  }, [products]);

  const categories = Object.keys(grouped);

  useEffect(() => {
    if (categories.length > 0 && !activeCategory) setActiveCategory(categories[0]);
  }, [categories]);

  useEffect(() => {
    const handleScroll = () => {
      for (const cat of categories) {
        const el = categoryRefs.current[cat];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 180) setActiveCategory(cat);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [categories]);

  const scrollToCategory = (cat) => {
    const el = categoryRefs.current[cat];
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 150;
      window.scrollTo({ top: y, behavior: 'smooth' });
      setActiveCategory(cat);
    }
  };

  const fetchMenu = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`http://localhost:5001/api/public/menu/${companyIdFromUrl}`);
      setCompany(res.data.company);
      setProducts(res.data.products || []);
    } catch (err) {
      setError('Menü yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMenu(); }, [companyIdFromUrl]);

  return (
    <div className="min-h-screen bg-white text-zinc-900">

      {/* Header — logo solda, başlık fontlu */}
      <div className="bg-white border-b border-zinc-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-5 py-5 flex items-center gap-4">
          {!logoError ? (
            <img src="/images/logo.png" alt="Zovex" onError={() => setLogoError(true)}
              className="w-14 h-14 rounded-xl flex-shrink-0"/>
          ) : (
            <div className="w-14 h-14 bg-zinc-900 text-white rounded-xl flex items-center justify-center text-2xl flex-shrink-0">Z</div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-brand text-2xl sm:text-3xl font-bold text-zinc-900 leading-none">
              {company ? company.name : 'Menü'}
            </h1>
            <p className="text-zinc-500 text-xs mt-1">
              {tableNoFromUrl ? `📍 ${tableNoFromUrl}` : 'Dijital Menü'}
            </p>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-zinc-400 text-xs">Hoş geldiniz</p>
            <p className="font-brand text-zinc-900 font-semibold text-sm">Afiyet olsun</p>
          </div>
        </div>

        {/* MENÜBAR — ortalı, yatay, sade */}
        {categories.length > 0 && (
          <div className="border-t border-zinc-100">
            <div className="max-w-4xl mx-auto px-3">
              <div className="flex gap-2 overflow-x-auto py-4 scrollbar-hide justify-center sm:justify-center">
                {categories.map(cat => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => scrollToCategory(cat)}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold whitespace-nowrap transition-all duration-200 text-sm ${
                        active
                          ? 'bg-zinc-900 text-white shadow-sm'
                          : 'bg-white text-zinc-600 border border-zinc-200 hover:border-zinc-400 hover:text-zinc-900'
                      }`}
                    >
                      <span className="text-base">{CATEGORY_ICONS[cat] || '🍴'}</span>
                      <span>{cat}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-500'}`}>
                        {grouped[cat]?.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* İçerik */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-zinc-400 text-lg animate-pulse">Menü yükleniyor...</div>
          </div>
        )}
        {error && (
          <div className="bg-zinc-100 border border-zinc-200 text-zinc-700 p-4 rounded-xl text-center">
            {error}
          </div>
        )}

        <div className="space-y-12">
          {Object.entries(grouped).map(([category, items]) => (
            <section
              key={category}
              ref={el => { categoryRefs.current[category] = el; }}
            >
              {/* Kategori Başlığı */}
              <div className="flex items-center gap-3 mb-5">
                <span className="text-2xl">{CATEGORY_ICONS[category] || '🍴'}</span>
                <h2 className="font-brand text-2xl font-bold text-zinc-900 tracking-tight">{category}</h2>
                <div className="flex-1 h-px bg-zinc-200 ml-1"></div>
                <span className="text-xs text-zinc-500 bg-zinc-100 px-2 py-1 rounded-full">{items.length}</span>
              </div>

              {/* Ürün Listesi */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="bg-white border border-zinc-200 rounded-2xl p-4 flex gap-4 hover:border-zinc-400 hover:shadow-md transition-all duration-200">
                    <img
                      src={item.image_url && item.image_url !== '' && item.image_url !== 'default.jpg'
                        ? item.image_url
                        : `${PLACEHOLDER}${encodeURIComponent(item.name)}`}
                      alt={item.name}
                      className="w-24 h-24 object-cover rounded-xl flex-shrink-0 border border-zinc-100"
                      onError={(e) => {
                        e.currentTarget.src = `${PLACEHOLDER}${encodeURIComponent(item.name)}`;
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-bold text-base leading-tight text-zinc-900">{item.name}</h3>
                        {/* Fiyat siyah */}
                        <span className="text-zinc-900 font-bold text-lg whitespace-nowrap">
                          {parseFloat(item.price).toFixed(2)} ₺
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-zinc-500 text-sm mt-2 leading-relaxed line-clamp-2">{item.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        {!loading && products.length > 0 && (
          <div className="text-center text-zinc-400 text-sm mt-12 pb-6">
            <p className="font-brand text-zinc-700 text-base">Afiyet olsun</p>
            <p className="mt-1 text-xs">{products.length} ürün · Zovex POS</p>
          </div>
        )}
      </div>
    </div>
  );
}
