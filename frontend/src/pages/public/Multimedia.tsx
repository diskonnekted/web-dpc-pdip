import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Video, Camera, Play } from 'lucide-react';
import DOMPurify from 'dompurify';

// Sanitasi embedCode: izinkan tag/media resmi platform (iframe, blockquote, script embed
// dari platform terpercaya) tetapi blokir atribut saksi seperti onerror/onload & javascript: URL.
const EMBED_DOMAINS = [
  'youtube.com', 'youtube-nocookie.com', 'youtu.be',
  'instagram.com', 'instagr.am',
  'tiktok.com',
];
const sanitizeEmbed = (html: string): string => {
  const clean = DOMPurify.sanitize(html, {
    ADD_TAGS: ['iframe', 'blockquote', 'script'],
    ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'target', 'async', 'charset'],
  });
  // Buang iframe yang src domainnya di luar whitelist
  return clean.replace(/<iframe\b[^>]*>/gi, (tag) => {
    const m = /src=["']([^"']+)["']/i.exec(tag);
    if (!m) return '';
    try {
      const host = new URL(m[1]).hostname.replace(/^www\./, '').toLowerCase();
      return EMBED_DOMAINS.some((d) => host === d || host.endsWith('.' + d)) ? tag : '';
    } catch {
      return '';
    }
  });
};

interface MultimediaItem {
  id: number;
  platform: string;
  title: string;
  embedCode: string;
  order: number;
  isActive: boolean;
}

const Multimedia = () => {
  const [items, setItems] = useState<MultimediaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const res = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/multimedia');
        const data = await res.json();
        setItems(data.filter((item: MultimediaItem) => item.isActive));
      } catch (error) {
        console.error("Failed to fetch multimedia", error);
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, []);

  const youtubeItems = items.filter(i => i.platform === 'YOUTUBE');
  const instagramItems = items.filter(i => i.platform === 'INSTAGRAM');
  const tiktokItems = items.filter(i => i.platform === 'TIKTOK');

  // Script di dalam embedCode (blockquote IG/TikTok) tidak dieksekusi via innerHTML.
  // Muat script embed resmi secara manual dan proses ulang blockquote yang ada.
  useEffect(() => {
    if (!items.length) return;

    const srcs = new Set<string>();
    items.forEach((i) => {
      i.embedCode.replace(/<script[^>]+src=["']([^"']+)["'][^>]*>/gi, (_, src) => {
        srcs.add(src);
        return _;
      });
    });

    srcs.forEach((src) => {
      if (!document.querySelector(`script[src="${src}"]`)) {
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.charset = 'utf-8';
        document.body.appendChild(s);
      } else if (src.includes('instagram') && (window as any).instgrm?.Embeds) {
        (window as any).instgrm.Embeds.process();
      }
    });
  }, [items]);

  return (
    <div className="bg-gray-50 min-h-screen pb-20">
      {/* Header Banner */}
      <section className="relative h-[40vh] flex items-center justify-center bg-brand-dark text-white pt-16">
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark to-transparent z-10"></div>
        <img 
          src="/media/apel-siaga-dpc-pdip-banjarnegara-jawa-tengah-sabtu-2762020_169.jpeg" 
          alt="Multimedia PDI Perjuangan" 
          className="absolute inset-0 w-full h-full object-cover z-0 opacity-30"
        />
        <div className="relative z-20 text-center px-4">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-black mb-4 uppercase"
          >
            Galeri <span className="text-brand-red">Multimedia</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-gray-300 font-light max-w-2xl mx-auto"
          >
            Saksikan berbagai dokumentasi kegiatan, pidato politik, dan pergerakan DPC PDI Perjuangan Banjarnegara di berbagai platform digital kami.
          </motion.p>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 mt-16 space-y-24">
        {loading ? (
          <div className="text-center py-20 text-gray-500">Memuat Galeri Multimedia...</div>
        ) : (
          <>
            {/* YouTube Section */}
            {youtubeItems.length > 0 && (
              <section>
                <div className="flex items-center space-x-3 mb-8 border-b border-gray-200 pb-4">
                  <div className="bg-red-600 p-3 rounded-lg text-white">
                    <Video size={28} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-brand-dark uppercase">Kanal YouTube</h2>
                    <p className="text-gray-500 text-sm">Video dokumentasi dan orasi politik terbaru</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8 items-stretch">
                  {youtubeItems.map((item) => (
                    <article key={item.id} className="group bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden flex flex-col h-full transition-shadow hover:shadow-xl">
                      <div className="relative w-full aspect-video bg-black overflow-hidden shrink-0">
                        <div
                          className="pdi-embed absolute inset-0 h-full w-full [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:h-full [&_iframe]:w-full"
                          dangerouslySetInnerHTML={{ __html: sanitizeEmbed(item.embedCode) }}
                        ></div>
                      </div>
                      <div className="flex-1 p-4 border-t border-gray-100 flex items-start">
                        <h3 className="font-bold text-base md:text-lg text-brand-dark leading-snug line-clamp-3">
                          {item.title}
                        </h3>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Instagram Section */}
            {instagramItems.length > 0 && (
              <section>
                <div className="flex items-center space-x-3 mb-8 border-b border-gray-200 pb-4">
                  <div className="bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 p-3 rounded-lg text-white">
                    <Camera size={28} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-brand-dark uppercase">Instagram</h2>
                    <p className="text-gray-500 text-sm">Momen visual dan liputan kegiatan terkini</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {instagramItems.map((item) => (
                    <article key={item.id} className="group bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden flex flex-col h-full">
                      <div className="flex-1 w-full overflow-hidden p-4 flex justify-center">
                        <div
                          className="pdi-embed w-full [&_iframe]:w-full [&_iframe]:h-full [&_blockquote]:w-full [&_blockquote]:min-w-0"
                          dangerouslySetInnerHTML={{ __html: sanitizeEmbed(item.embedCode) }}
                        ></div>
                      </div>
                      <div className="p-4 border-t border-gray-100">
                        <h3 className="font-bold text-base md:text-lg text-brand-dark leading-snug line-clamp-3">{item.title}</h3>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* TikTok Section */}
            {tiktokItems.length > 0 && (
              <section>
                <div className="flex items-center space-x-3 mb-8 border-b border-gray-200 pb-4">
                  <div className="bg-black p-3 rounded-lg text-white">
                    <Play size={28} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-brand-dark uppercase">TikTok</h2>
                    <p className="text-gray-500 text-sm">Konten edukasi politik dan keseharian kader</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {tiktokItems.map((item) => (
                    <article key={item.id} className="group bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden flex flex-col h-full">
                      <div className="flex-1 w-full overflow-hidden p-4 flex justify-center">
                        <div
                          className="pdi-embed w-full [&_iframe]:w-full [&_iframe]:h-full"
                          dangerouslySetInnerHTML={{ __html: sanitizeEmbed(item.embedCode) }}
                        ></div>
                      </div>
                      <div className="p-4 border-t border-gray-100">
                        <h3 className="font-bold text-base md:text-lg text-brand-dark leading-snug line-clamp-3">{item.title}</h3>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {items.length === 0 && (
              <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-xl font-bold text-gray-500">Belum ada konten multimedia yang diterbitkan.</h3>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Multimedia;
