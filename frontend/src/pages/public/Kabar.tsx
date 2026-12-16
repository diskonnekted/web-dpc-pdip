import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Search, X, SearchX, Tag, Eye } from 'lucide-react';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/articles';
const CATEGORIES_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/categories';

const Kabar = () => {
  const [articles, setArticles] = useState<any[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [searchParams, setSearchParams] = useSearchParams();

  // Sinkron filter kategori dengan URL (?category=Nama) — bisa dari link badge berita di Home
  useEffect(() => {
    const c = searchParams.get('category');
    setActiveCategory(c && c !== 'Semua' ? c : 'Semua');
  }, [searchParams]);

  const applyCategory = (cat: string) => {
    setActiveCategory(cat);
    setSearchParams(cat === 'Semua' ? {} : { category: cat });
  };

  // Daftar kategori dari server
  useEffect(() => {
    axios.get(CATEGORIES_URL)
      .then(res => setCategories(res.data))
      .catch(() => setCategories([]));
  }, []);

  // Debounce: tunggu 300ms setelah berhenti mengetik baru fetch
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setLoading(true);
    const params: any = {};
    if (search) params.search = search;
    if (activeCategory && activeCategory !== 'Semua') params.category = activeCategory;
    axios.get(API_URL, { params })
      .then(res => {
        setArticles(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching articles:", err);
        setLoading(false);
      });
  }, [search, activeCategory]);

  return (
    <div className="pt-24 pb-20 bg-gray-50 min-h-screen">
      <div className="container mx-auto px-4">
        <h1 className="text-4xl font-bold text-center text-brand-dark mb-8">Kabar Banteng</h1>

        {/* Kolom Pencarian */}
        <div className="max-w-xl mx-auto mb-10">
          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari berita: judul, isi, kategori, atau tagar…"
              className="w-full pl-11 pr-10 py-3 bg-white border border-gray-300 rounded-full shadow-sm focus:ring-2 focus:ring-brand-red focus:border-brand-red focus:outline-none text-gray-800 text-sm transition"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
                title="Bersihkan pencarian"
              >
                <X size={16} />
              </button>
            )}
          </div>
          {search && !loading && (
            <p className="text-center text-sm text-gray-500 mt-3">
              {articles.length > 0
                ? <>Menampilkan <span className="font-bold text-brand-red">{articles.length}</span> hasil untuk <span className="font-semibold text-gray-700">“{search}”</span></>
                : null}
            </p>
          )}
        </div>

        {/* Filter Kategori */}
        {categories.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            {['Semua', ...categories.map(c => c.name)].map(cat => (
              <button
                key={cat}
                onClick={() => applyCategory(cat)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                  activeCategory === cat
                    ? 'bg-brand-red text-white shadow-md shadow-red-200'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-red hover:text-brand-red'
                }`}
              >
                {cat !== 'Semua' && <Tag size={13} className={activeCategory === cat ? 'text-white' : 'text-brand-red'} />}
                {cat}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-brand-red"></div>
          </div>
        ) : articles.length === 0 ? (
          search ? (
            // Tidak ada hasil pencarian
            <div className="text-center text-gray-500 py-12 bg-white rounded-xl shadow-sm border border-gray-100 max-w-xl mx-auto">
              <SearchX size={40} className="mx-auto text-gray-300 mb-3" />
              <h3 className="text-xl font-medium text-gray-700">Tidak ada berita yang cocok.</h3>
              <p className="text-sm text-gray-400 mt-1">
                Tidak ditemukan hasil untuk “{search}”. Coba kata kunci lain atau tagar, mis. <span className="font-semibold">pdip</span>.
              </p>
              <button
                onClick={() => setSearchInput('')}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-brand-red hover:bg-red-700 rounded-full transition-colors"
              >
                Tampilkan Semua Berita
              </button>
            </div>
          ) : (
            <div className="text-center text-gray-500 py-12 bg-white rounded-xl shadow-sm border border-gray-100">
              <h3 className="text-xl font-medium">
                {activeCategory !== 'Semua' ? <>Belum ada berita pada kategori <span className="text-brand-red">{activeCategory}</span>.</> : 'Belum ada berita yang dipublikasikan.'}
              </h3>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {articles.map((article: any, index: number) => (
              <motion.div
                key={article.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow border border-gray-100"
              >
                <div className="h-48 bg-gray-200">
                  {article.imageUrl ? (
                    <img src={article.imageUrl} alt={article.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-500">
                      Tidak ada gambar
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <button
                    onClick={() => applyCategory(article.category)}
                    className="text-xs font-semibold text-brand-red uppercase tracking-wider hover:text-red-700 hover:underline"
                    title={`Lihat semua berita ${article.category}`}
                  >
                    {article.category}
                  </button>
                  <h4 className="text-xl font-bold mt-2 mb-3 text-brand-dark">{article.title}</h4>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                    {article.content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)}
                  </p>
                  {article.tags && article.tags.trim() && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {article.tags.split(',').map((t: string) => t.trim()).filter(Boolean).slice(0, 3).map((tag: string) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-full text-[10px] font-bold uppercase tracking-wide cursor-pointer hover:bg-brand-red hover:text-white hover:border-brand-red transition-colors"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span>{new Date(article.createdAt).toLocaleDateString('id-ID')}</span>
                      <span className="inline-flex items-center gap-1 text-gray-400" title="Jumlah dibaca">
                        <Eye size={13} /> {article.views || 0}
                      </span>
                    </div>
                    <a href={`/kabar/${article.slug}`} className="text-brand-red font-semibold hover:text-red-700 text-sm">
                      Baca Selengkapnya
                    </a>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Kabar;
