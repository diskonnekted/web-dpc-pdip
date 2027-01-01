import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, User, ChevronLeft, Tag, Eye, Link2 } from 'lucide-react';
import DOMPurify from 'dompurify';

interface Article {
  id: number;
  title: string;
  slug: string;
  content: string;
  imageUrl: string | null;
  category: string;
  tags: string | null;
  views: number;
  createdAt: string;
}

const KabarDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/kabar/${slug}`
    : '';
  const shareText = article ? `Baca: ${article.title}` : '';

  const shareLinks = [
    {
      name: 'Facebook',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      color: 'bg-[#1877F2] hover:bg-[#0d5fd1]',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z" />
        </svg>
      ),
    },
    {
      name: 'X / Twitter',
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
      color: 'bg-black hover:bg-gray-800',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    {
      name: 'WhatsApp',
      url: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`,
      color: 'bg-[#25D366] hover:bg-[#1eb857]',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      ),
    },
    {
      name: 'Telegram',
      url: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
      color: 'bg-[#229ED9] hover:bg-[#1b85b8]',
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      ),
    },
  ];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Gagal menyalin link:', error);
    }
  };

  useEffect(() => {
    const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const fetchArticle = async () => {
      try {
        const res = await fetch(`${API}/api/articles/${slug}`);
        if (!res.ok) throw new Error('Not found');
        const data = await res.json();
        setArticle(data);
        // Catat satu view per sesi browser per artikel (hindari inflasi saat reload)
        const key = `viewed:${slug}`;
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          fetch(`${API}/api/articles/${slug}/view`, { method: 'POST' }).catch(() => {});
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-brand-red font-bold text-xl animate-pulse">Memuat Berita...</div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <h1 className="text-4xl font-black text-brand-dark mb-4">404</h1>
        <p className="text-gray-500 mb-8">Berita tidak ditemukan atau telah dihapus.</p>
        <Link to="/kabar" className="bg-brand-red text-white px-6 py-3 rounded-full font-bold hover:bg-red-800 transition">
          Kembali ke Kabar
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-20">
      <div className="container mx-auto px-4 md:px-8 pt-12 md:pt-20 max-w-4xl">
        <Link to="/kabar" className="inline-flex items-center text-gray-500 hover:text-brand-red font-semibold text-sm mb-8 transition">
          <ChevronLeft size={16} className="mr-1" />
          KEMBALI KE INDEKS BERITA
        </Link>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="mb-6 flex items-center gap-3 text-sm font-bold">
            <span className="bg-brand-red text-white px-3 py-1 rounded-full uppercase tracking-wider text-xs">
              {article.category.replace('-', ' ')}
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-500 text-xs font-semibold border border-gray-200 px-3 py-1 rounded-full">
              <Eye size={12} /> {article.views || 0} dibaca
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-brand-dark leading-tight mb-6">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center text-sm text-gray-500 mb-8 gap-4 border-b border-gray-200 pb-6">
            <div className="flex items-center">
              <Calendar size={16} className="mr-2 text-brand-red" />
              {new Date(article.createdAt).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
            <div className="flex items-center">
              <User size={16} className="mr-2 text-brand-red" />
              Admin DPC
            </div>
          </div>
        </motion.div>

        {/* Tombol Share ke Media Sosial */}
        <div className="flex flex-wrap items-center gap-2 mb-10">
          <span className="text-sm font-bold text-gray-600 uppercase tracking-wider mr-1">
            Bagikan:
          </span>
          {shareLinks.map((platform) => (
            <a
              key={platform.name}
              href={platform.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Bagikan ke ${platform.name}`}
              title={`Bagikan ke ${platform.name}`}
              className={`${platform.color} text-white w-10 h-10 rounded-full flex items-center justify-center transition transform hover:scale-110 shadow-sm`}
            >
              {platform.icon}
            </a>
          ))}
          <button
            onClick={handleCopyLink}
            aria-label="Salin link"
            title="Salin link"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition transform hover:scale-110 shadow-sm border ${
              copied
                ? 'bg-brand-red border-brand-red text-white'
                : 'bg-white border-gray-300 text-gray-600 hover:border-brand-red hover:text-brand-red'
            }`}
          >
            {copied ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            ) : (
              <Link2 size={18} />
            )}
          </button>
          {copied && <span className="text-sm font-semibold text-brand-red">Link tersalin!</span>}
        </div>

        {article.imageUrl && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mb-10 rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-white"
          >
            <img 
              src={article.imageUrl} 
              alt={article.title} 
              className="w-full h-auto max-h-[500px] object-cover"
            />
          </motion.div>
        )}

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="article-content max-w-none text-gray-800"
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(article.content) }}
        />
        
        <div className="mt-16 pt-8 border-t border-gray-200">
          <h3 className="font-bold text-xl mb-4 flex items-center text-brand-dark">
            <Tag size={20} className="mr-2 text-brand-red" />
            Topik Terkait
          </h3>
          <div className="flex flex-wrap gap-2">
            {article.tags && article.tags.trim()
              ? article.tags.split(',').filter(t => t.trim()).map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-xs font-bold uppercase cursor-pointer hover:bg-brand-red hover:text-white transition"
                  >
                    #{tag.trim()}
                  </span>
                ))
              : (
                <>
                  <span className="px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-xs font-bold uppercase cursor-pointer hover:bg-gray-300">PDI Perjuangan</span>
                  <span className="px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-xs font-bold uppercase cursor-pointer hover:bg-gray-300">Banjarnegara</span>
                </>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default KabarDetail;
