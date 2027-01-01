import { useEffect, useState, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, Camera, Loader2, Images } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface GalleryPhoto {
  id: number;
  url: string;
  caption?: string | null;
}

interface Gallery {
  id: number;
  title: string;
  cover: string;
  isActive: boolean;
  photos: GalleryPhoto[];
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Galeri = () => {
  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<Gallery | null>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    fetch(`${API_URL}/api/galleries`)
      .then((res) => res.json())
      .then((data) => setGalleries(Array.isArray(data) ? data.filter((g: Gallery) => g.isActive) : []))
      .catch(() => setGalleries([]))
      .finally(() => setLoading(false));
  }, []);

  const openGallery = (g: Gallery) => {
    setActive(g);
    setIndex(0);
  };

  const nextPhoto = useCallback(() => {
    setActive((g) => {
      if (!g) return g;
      setIndex((i) => (i + 1) % g.photos.length);
      return g;
    });
  }, []);

  const prevPhoto = useCallback(() => {
    setActive((g) => {
      if (!g) return g;
      setIndex((i) => (i - 1 + g.photos.length) % g.photos.length);
      return g;
    });
  }, []);

  // Navigasi keyboard di lightbox
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
      if (e.key === 'ArrowRight') nextPhoto();
      if (e.key === 'ArrowLeft') prevPhoto();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, nextPhoto, prevPhoto]);

  const current = active?.photos?.[index];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="relative h-[30vh] flex items-center justify-center bg-brand-dark text-white overflow-hidden">
        <img
          src="/kegiatan.jpg"
          alt="Galeri Kegiatan DPC PDI Perjuangan Banjarnegara"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-brand-dark opacity-70"></div>
        <div className="absolute inset-0 bg-brand-red opacity-20 mix-blend-multiply"></div>
        <div className="relative z-20 text-center px-4 mt-8">
          <span className="text-brand-gold font-bold tracking-widest uppercase mb-2 block">Dokumentasi</span>
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight">
            Galeri <span className="text-brand-red">Kegiatan</span>
          </h1>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 md:px-8">
          {loading ? (
            <div className="flex justify-center py-24">
              <Loader2 size={36} className="animate-spin text-brand-red" />
            </div>
          ) : galleries.length === 0 ? (
            <div className="text-center py-24">
              <Images size={48} className="mx-auto text-zinc-300 mb-4" />
              <p className="text-zinc-500">Belum ada galeri yang dipublikasikan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {galleries.map((g) => (
                <button
                  key={g.id}
                  onClick={() => openGallery(g)}
                  className="group relative rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 text-left focus:outline-none focus:ring-2 focus:ring-brand-red"
                >
                  <div className="relative aspect-[4/3] bg-zinc-100">
                    <img
                      src={g.cover}
                      alt={g.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => ((e.target as HTMLImageElement).src = '/logopdip.png')}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"></div>
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <div className="flex items-center gap-2 text-white/90 text-xs font-bold uppercase tracking-wider mb-1">
                        <Camera size={14} className="text-brand-gold" />
                        {g.photos?.length || 0} Foto
                      </div>
                      <h3 className="text-white font-bold text-lg leading-tight">{g.title}</h3>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/95 flex flex-col"
            onClick={() => setActive(null)}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4 border-b border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <h3 className="text-white font-bold text-lg">{active.title}</h3>
                <p className="text-white/50 text-sm">
                  {index + 1} dari {active.photos.length}
                </p>
              </div>
              <button
                onClick={() => setActive(null)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Tutup galeri"
              >
                <X size={22} />
              </button>
            </div>

            {/* Foto utama */}
            <div
              className="flex-1 flex items-center justify-center relative px-14 py-6"
              onClick={(e) => e.stopPropagation()}
            >
              <AnimatePresence mode="wait">
                {current && (
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.2 }}
                    className="max-w-full max-h-full flex flex-col items-center"
                  >
                    <img
                      src={current.url}
                      alt={current.caption || `Foto ${index + 1}`}
                      className="max-h-[70vh] max-w-full object-contain rounded-lg shadow-2xl"
                    />
                    {current.caption && (
                      <p className="text-white/80 text-sm md:text-base italic text-center mt-4 max-w-2xl">
                        {current.caption}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Navigasi prev/next */}
              {active.photos.length > 1 && (
                <>
                  <button
                    onClick={prevPhoto}
                    className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-brand-red text-white transition-colors"
                    aria-label="Foto sebelumnya"
                  >
                    <ChevronLeft size={26} />
                  </button>
                  <button
                    onClick={nextPhoto}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-brand-red text-white transition-colors"
                    aria-label="Foto berikutnya"
                  >
                    <ChevronRight size={26} />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail strip */}
            {active.photos.length > 1 && (
              <div
                className="flex gap-2 px-5 py-4 border-t border-white/10 overflow-x-auto justify-start md:justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                {active.photos.map((p, i) => (
                  <button
                    key={p.id}
                    onClick={() => setIndex(i)}
                    className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                      i === index ? 'border-brand-red opacity-100' : 'border-transparent opacity-50 hover:opacity-90'
                    }`}
                  >
                    <img src={p.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Galeri;
