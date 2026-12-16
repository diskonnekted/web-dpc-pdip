import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { saveContentSection, DEFAULT_CONTENT } from '../../content/useContent';
import ImageUpload from '../../components/ImageUpload';

// ============================================================
// Skema section editor konten landing page.
// key = nama key "cms_*" di database; fields = bidang yang diedit.
// type: 'text' | 'textarea' | 'image' | 'url'
// ============================================================
type FieldType = 'text' | 'textarea' | 'image' | 'url';
interface FieldDef { name: string; label: string; type?: FieldType; rows?: number }
interface ArrayDef { name: string; label: string; itemLabel: string; fields: FieldDef[] }
interface SectionDef {
  key: string;
  title: string;
  desc: string;
  fields: FieldDef[];
  arrays?: ArrayDef[];
}

const SECTIONS: SectionDef[] = [
  {
    key: 'cms_topbar',
    title: 'Topbar & Sosial Media',
    desc: 'Teks info di bar atas dan link sosial media partai. Kosongkan link untuk menyembunyikan ikon.',
    fields: [
      { name: 'text1', label: 'Teks Kiri (soliditas)' },
      { name: 'text2', label: 'Teks Kanan (gotong royong)' },
      { name: 'instagram', label: 'Link Instagram', type: 'url' },
      { name: 'youtube', label: 'Link YouTube', type: 'url' },
      { name: 'facebook', label: 'Link Facebook (kosong = sembunyi)', type: 'url' },
      { name: 'twitter', label: 'Link Twitter/X (kosong = sembunyi)', type: 'url' },
      { name: 'tiktok', label: 'Link TikTok (kosong = sembunyi)', type: 'url' },
    ],
  },
  {
    key: 'cms_hero',
    title: 'Hero / Banner Utama',
    desc: 'Judul besar, subjudul, tombol aksi, dan gambar latar (banner) di bagian paling atas beranda.',
    fields: [
      { name: 'image', label: 'Gambar Banner Hero (background)', type: 'image' },
      { name: 'title1', label: 'Judul Baris 1' },
      { name: 'title2', label: 'Judul Baris 2 (aksen warna)' },
      { name: 'subtitle', label: 'Subjudul', type: 'textarea', rows: 3 },
      { name: 'ctaText', label: 'Teks Tombol' },
      { name: 'ctaLink', label: 'Link Tombol' },
    ],
  },
  {
    key: 'cms_sambutan',
    title: 'Sambutan Ketua DPC',
    desc: 'Kutipan, teks sambutan, identitas ketua, dan foto ketua (upload file).',
    fields: [
      { name: 'label', label: 'Label Section' },
      { name: 'heading1', label: 'Judul Baris 1' },
      { name: 'heading2', label: 'Judul Baris 2 (aksen warna)' },
      { name: 'quote', label: 'Kutipan', type: 'textarea', rows: 4 },
      { name: 'text', label: 'Teks Sambutan', type: 'textarea', rows: 5 },
      { name: 'name', label: 'Nama Ketua' },
      { name: 'title', label: 'Jabatan' },
      { name: 'masaBakti', label: 'Masa Bakti' },
      { name: 'img', label: 'Foto Ketua', type: 'image' },
      { name: 'ctaText', label: 'Teks Tombol' },
    ],
  },
  {
    key: 'cms_tentang',
    title: 'Tentang Kami',
    desc: 'Judul, deskripsi, 4 poin keunggulan, dan foto kegiatan.',
    fields: [
      { name: 'label', label: 'Label Section' },
      { name: 'heading', label: 'Judul' },
      { name: 'text', label: 'Deskripsi', type: 'textarea', rows: 4 },
      { name: 'img', label: 'Foto Kegiatan', type: 'image' },
      { name: 'ctaText', label: 'Teks Tombol' },
    ],
    arrays: [{ name: 'checks', label: 'Poin Keunggulan', itemLabel: 'Poin', fields: [{ name: 'text', label: 'Teks Poin' }] }],
  },
  {
    key: 'cms_agenda',
    title: 'Agenda Terdekat',
    desc: 'Kartu agenda dengan hitung mundur di beranda. Format tanggal bebas (mis. "21 Mei 2026, 10:00 WIB").',
    fields: [
      { name: 'label', label: 'Label Section' },
      { name: 'title', label: 'Judul Agenda' },
      { name: 'date', label: 'Tanggal & Waktu' },
      { name: 'location', label: 'Lokasi' },
    ],
  },
  {
    key: 'cms_programs',
    title: 'Program Kerja',
    desc: '4 kartu program di beranda. Upload gambar dan tulis deskripsi nyata (bukan lorem ipsum).',
    fields: [
      { name: 'label', label: 'Label Section' },
      { name: 'heading1', label: 'Judul Baris 1' },
      { name: 'heading2', label: 'Judul Baris 2 (aksen warna)' },
    ],
    arrays: [
      {
        name: 'items',
        label: 'Kartu Program',
        itemLabel: 'Program',
        fields: [
          { name: 'title', label: 'Judul' },
          { name: 'img', label: 'Gambar', type: 'image' },
          { name: 'desc', label: 'Deskripsi', type: 'textarea', rows: 3 },
        ],
      },
    ],
  },
  {
    key: 'cms_instagram',
    title: 'Section Instagram',
    desc: 'Judul section dan 6 kartu foto. Upload gambar kegiatan terbaru.',
    fields: [
      { name: 'heading', label: 'Judul Section' },
      { name: 'subtitle', label: 'Subjudul', type: 'textarea', rows: 2 },
      { name: 'profileUrl', label: 'Link Profil Instagram', type: 'url' },
      { name: 'handle', label: 'Username (@...)' },
    ],
    arrays: [
      {
        name: 'posts',
        label: 'Foto Post',
        itemLabel: 'Post',
        fields: [
          { name: 'text', label: 'Keterangan' },
          { name: 'img', label: 'Gambar', type: 'image' },
        ],
      },
    ],
  },
  {
    key: 'cms_faq',
    title: 'FAQ / Tanya Jawab',
    desc: 'Pertanyaan dan jawaban yang tampil di beranda. Tambah/hapus sesuai kebutuhan.',
    fields: [
      { name: 'label', label: 'Label Section' },
      { name: 'heading1', label: 'Judul Bagian 1' },
      { name: 'heading2', label: 'Judul Bagian 2' },
      { name: 'heading3', label: 'Judul Bagian 3 (aksen warna)' },
      { name: 'intro', label: 'Teks Penutup', type: 'textarea', rows: 3 },
    ],
    arrays: [
      {
        name: 'items',
        label: 'Daftar Pertanyaan',
        itemLabel: 'FAQ',
        fields: [
          { name: 'q', label: 'Pertanyaan' },
          { name: 'a', label: 'Jawaban', type: 'textarea', rows: 3 },
        ],
      },
    ],
  },
  {
    key: 'cms_blog',
    title: 'Section Berita & Artikel Fallback',
    desc: 'Judul section berita. Artikel fallback tampil HANYA jika API berita gagal — tulis judul netral, bukan berita palsu.',
    fields: [
      { name: 'label', label: 'Label Section' },
      { name: 'heading1', label: 'Judul Baris 1' },
      { name: 'heading2', label: 'Kata Sambung' },
      { name: 'headingHighlight', label: 'Judul Aksen Warna' },
      { name: 'ctaText', label: 'Teks Tombol' },
      { name: 'placeholderImg', label: 'Gambar Placeholder', type: 'image' },
    ],
    arrays: [
      {
        name: 'fallbacks',
        label: 'Artikel Fallback',
        itemLabel: 'Artikel',
        fields: [
          { name: 'title', label: 'Judul' },
          { name: 'img', label: 'Gambar', type: 'image' },
          { name: 'category', label: 'Kategori' },
        ],
      },
    ],
  },
  {
    key: 'cms_footer',
    title: 'Footer & Peta',
    desc: 'Deskripsi, kontak, sosial media, koordinat Google Maps, dan teks copyright.',
    fields: [
      { name: 'description', label: 'Deskripsi Singkat', type: 'textarea', rows: 3 },
      { name: 'address', label: 'Alamat Kantor' },
      { name: 'email', label: 'Email' },
      { name: 'phone', label: 'Telepon' },
      { name: 'instagram', label: 'Link Instagram', type: 'url' },
      { name: 'youtube', label: 'Link YouTube', type: 'url' },
      { name: 'facebook', label: 'Link Facebook (kosong = sembunyi)', type: 'url' },
      { name: 'twitter', label: 'Link Twitter/X (kosong = sembunyi)', type: 'url' },
      { name: 'tiktok', label: 'Link TikTok (kosong = sembunyi)', type: 'url' },
      { name: 'mapCoords', label: 'Koordinat Peta (lat,lng)' },
      { name: 'copyright', label: 'Teks Copyright' },
    ],
  },
  {
    key: 'cms_kontak',
    title: 'Halaman Kontak',
    desc: 'Informasi kontak resmi di halaman Kontak.',
    fields: [
      { name: 'address', label: 'Alamat' },
      { name: 'email', label: 'Email' },
      { name: 'phone', label: 'Telepon' },
      { name: 'wa', label: 'Nomor WA (format 62xxx, kosong = sembunyi)' },
      { name: 'mapCoords', label: 'Koordinat Peta (lat,lng)' },
    ],
  },
  {
    key: 'cms_kippip',
    title: 'Layanan KIP/PIP',
    desc: 'Daftar syarat program PIP dan KIP Kuliah. Perbarui setiap tahun ajaran baru.',
    fields: [
      { name: 'pipTitle', label: 'Judul PIP' },
      { name: 'pipDesc', label: 'Deskripsi PIP', type: 'textarea', rows: 3 },
      { name: 'kipTitle', label: 'Judul KIP Kuliah' },
      { name: 'kipDesc', label: 'Deskripsi KIP Kuliah', type: 'textarea', rows: 3 },
    ],
    arrays: [
      { name: 'syaratPip', label: 'Syarat PIP', itemLabel: 'Syarat', fields: [{ name: 'text', label: 'Isi Syarat' }] },
      { name: 'syaratKip', label: 'Syarat KIP Kuliah', itemLabel: 'Syarat', fields: [{ name: 'text', label: 'Isi Syarat' }] },
    ],
  },
  {
    key: 'cms_genz_home',
    title: 'Mode GenZ — Beranda',
    desc: 'Statistik, leaderboard, dan aktivitas terbaru di halaman GenZ. HANYA isi angka nyata — jangan fiktif.',
    fields: [],
    arrays: [
      {
        name: 'stats',
        label: 'Statistik',
        itemLabel: 'Statistik',
        fields: [
          { name: 'title', label: 'Judul' },
          { name: 'val', label: 'Nilai' },
          { name: 'desc', label: 'Keterangan' },
        ],
      },
      {
        name: 'leaderboard',
        label: 'Leaderboard',
        itemLabel: 'Kader',
        fields: [
          { name: 'name', label: 'Nama' },
          { name: 'PAC', label: 'PAC' },
          { name: 'level', label: 'Level' },
          { name: 'xp', label: 'XP' },
          { name: 'avatar', label: 'Avatar (path/URL)', type: 'image' },
        ],
      },
      {
        name: 'activities',
        label: 'Aktivitas Terbaru',
        itemLabel: 'Aktivitas',
        fields: [
          { name: 'user', label: 'User' },
          { name: 'action', label: 'Aksi' },
          { name: 'detail', label: 'Detail' },
          { name: 'time', label: 'Waktu' },
          { name: 'xp', label: 'XP' },
        ],
      },
    ],
  },
  {
    key: 'cms_marhaen_feed',
    title: 'Mode GenZ — Marhaen Feed (Video)',
    desc: 'Video reels dengan komentar. Gunakan link video (.mp4) milik partai, bukan video sample.',
    fields: [],
    arrays: [
      {
        name: 'videos',
        label: 'Video',
        itemLabel: 'Video',
        fields: [
          { name: 'title', label: 'Judul Video' },
          { name: 'url', label: 'Link Video (.mp4)', type: 'url' },
          { name: 'author', label: 'Author (@...)' },
        ],
      },
    ],
  },
  {
    key: 'cms_pac_list',
    title: 'Mode GenZ — Daftar PAC',
    desc: 'Pilihan PAC (Pimpinan Anak Cabang) yang muncul di profil kader. Lengkapi semua kecamatan.',
    fields: [],
    arrays: [{ name: 'items', label: 'Daftar PAC', itemLabel: 'PAC', fields: [{ name: 'text', label: 'Nama PAC' }] }],
  },
];

const inputCls = 'w-full border border-gray-300 rounded p-2.5 text-sm bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 focus:border-brand-red focus:ring-0';
const labelCls = 'block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide';

const AdminKontenLanding: React.FC = () => {
  const [values, setValues] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ key: string; ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({ cms_topbar: true });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/settings');
        const data = await res.json();
        const init: Record<string, any> = {};
        for (const s of SECTIONS) {
          const k = s.key;
          if (data[k]) {
            try { init[k] = typeof data[k] === 'string' ? JSON.parse(data[k]) : data[k]; }
            catch { init[k] = DEFAULT_CONTENT[k]; }
          } else {
            init[k] = JSON.parse(JSON.stringify(DEFAULT_CONTENT[k]));
          }
        }
        // cms_pac_list & cms_pac_list items default berbentuk array string -> konversi ke [{text}]
        if (!Array.isArray(init.cms_pac_list?.[0]) && init.cms_pac_list?.length && typeof init.cms_pac_list[0] === 'string') {
          init.cms_pac_list = init.cms_pac_list.map((t: any) => ({ text: t }));
        }
        if (init.cms_kippip && Array.isArray(init.cms_kippip.syaratPip) && typeof init.cms_kippip.syaratPip[0] === 'string') {
          init.cms_kippip.syaratPip = init.cms_kippip.syaratPip.map((t: any) => ({ text: t }));
          init.cms_kippip.syaratKip = init.cms_kippip.syaratKip.map((t: any) => ({ text: t }));
        }
        setValues(init);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const setField = (sKey: string, name: string, val: any) => {
    setValues((v) => ({ ...v, [sKey]: { ...v[sKey], [name]: val } }));
  };

  const setArrayItem = (sKey: string, arrName: string, idx: number, fName: string, val: any) => {
    setValues((v) => {
      const arr = [...(v[sKey][arrName] || [])];
      arr[idx] = { ...arr[idx], [fName]: val };
      return { ...v, [sKey]: { ...v[sKey], [arrName]: arr } };
    });
  };

  const addItem = (sKey: string, arrName: string, fields: FieldDef[]) => {
    setValues((v) => {
      const blank: any = {};
      fields.forEach((f) => (blank[f.name] = ''));
      return { ...v, [sKey]: { ...v[sKey], [arrName]: [...(v[sKey][arrName] || []), blank] } };
    });
  };

  const removeItem = (sKey: string, arrName: string, idx: number) => {
    setValues((v) => {
      const arr = (v[sKey][arrName] || []).filter((_: any, i: number) => i !== idx);
      return { ...v, [sKey]: { ...v[sKey], [arrName]: arr } };
    });
  };

  const saveSection = async (sKey: string) => {
    const token = localStorage.getItem('admin_token');
    if (!token) { setMsg({ key: sKey, ok: false, text: 'Sesi habis — silakan login ulang.' }); return; }
    setSavingKey(sKey);
    setMsg(null);
    try {
      let val: any = values[sKey];
      // kembalikan ke format array string sederhana untuk section polos
      if (sKey === 'cms_pac_list') {
        val = (val.items || []).map((i: any) => i.text);
      } else if (sKey === 'cms_kippip') {
        val = {
          ...val,
          syaratPip: (val.syaratPip || []).map((i: any) => i.text),
          syaratKip: (val.syaratKip || []).map((i: any) => i.text),
        };
      }
      await saveContentSection(sKey, val, token);
      setMsg({ key: sKey, ok: true, text: 'Berhasil disimpan! Perubahan tampil di halaman publik (refresh jika belum).' });
    } catch (err: any) {
      setMsg({ key: sKey, ok: false, text: err?.response?.data?.error || 'Gagal menyimpan. Cek koneksi/kredensial.' });
    } finally {
      setSavingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-3 text-gray-500">
        <Loader2 className="animate-spin" size={20} /> Memuat konten landing page...
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Konten Landing Page</h2>
        <p className="text-gray-500 text-sm mt-1">
          Edit semua teks, gambar, dan link di halaman publik. Setiap section disimpan terpisah.
        </p>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((s) => {
          const isOpen = !!open[s.key];
          return (
            <div key={s.key} className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700">
              <button
                type="button"
                onClick={() => setOpen((o) => ({ ...o, [s.key]: !o[s.key] }))}
                className="w-full flex items-center justify-between p-5 text-left"
              >
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white">{s.title}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{s.desc}</p>
                </div>
                {isOpen ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
              </button>

              {isOpen && (
                <div className="px-5 pb-5 border-t border-gray-100 dark:border-zinc-700 pt-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {s.fields.map((f) => (
                      <div key={f.name}>
                        <label className={labelCls}>{f.label}</label>
                        {f.type === 'textarea' ? (
                          <textarea
                            rows={f.rows || 3}
                            className={inputCls}
                            value={values[s.key]?.[f.name] ?? ''}
                            onChange={(e) => setField(s.key, f.name, e.target.value)}
                          />
                        ) : f.type === 'image' ? (
                          <ImageUpload
                            value={values[s.key]?.[f.name] ?? ''}
                            onChange={(url) => setField(s.key, f.name, url)}
                          />
                        ) : (
                          <input
                            type="text"
                            className={inputCls}
                            value={values[s.key]?.[f.name] ?? ''}
                            onChange={(e) => setField(s.key, f.name, e.target.value)}
                            placeholder={f.type === 'url' ? 'https://...' : ''}
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  {s.arrays?.map((arr) => (
                    <div key={arr.name} className="mt-6">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300">{arr.label}</h4>
                        <button
                          type="button"
                          onClick={() => addItem(s.key, arr.name, arr.fields)}
                          className="text-xs bg-brand-red text-white px-3 py-1.5 rounded-lg hover:bg-red-700 flex items-center gap-1"
                        >
                          <Plus size={14} /> Tambah {arr.itemLabel}
                        </button>
                      </div>
                      <div className="space-y-3">
                        {(values[s.key]?.[arr.name] || []).map((item: any, idx: number) => (
                          <div key={idx} className="border border-gray-200 dark:border-zinc-700 rounded-lg p-4 bg-gray-50 dark:bg-zinc-900 relative">
                            <button
                              type="button"
                              onClick={() => removeItem(s.key, arr.name, idx)}
                              className="absolute top-3 right-3 text-red-500 hover:text-red-700"
                              title={`Hapus ${arr.itemLabel} #${idx + 1}`}
                            >
                              <Trash2 size={16} />
                            </button>
                            <div className="text-xs font-bold text-gray-400 mb-3">{arr.itemLabel} #{idx + 1}</div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {arr.fields.map((f) => (
                                <div key={f.name}>
                                  <label className={labelCls}>{f.label}</label>
                                  {f.type === 'textarea' ? (
                                    <textarea
                                      rows={f.rows || 2}
                                      className={inputCls}
                                      value={item[f.name] ?? ''}
                                      onChange={(e) => setArrayItem(s.key, arr.name, idx, f.name, e.target.value)}
                                    />
                                  ) : f.type === 'image' ? (
                                    <ImageUpload
                                      value={item[f.name] ?? ''}
                                      onChange={(url) => setArrayItem(s.key, arr.name, idx, f.name, url)}
                                    />
                                  ) : (
                                    <input
                                      type="text"
                                      className={inputCls}
                                      value={item[f.name] ?? ''}
                                      onChange={(e) => setArrayItem(s.key, arr.name, idx, f.name, e.target.value)}
                                      placeholder={f.type === 'url' ? 'https://...' : ''}
                                    />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="pt-5 mt-5 border-t border-gray-100 dark:border-zinc-700 flex items-center gap-4">
                    <button
                      type="button"
                      disabled={savingKey === s.key}
                      onClick={() => saveSection(s.key)}
                      className="bg-brand-red text-white hover:bg-red-700 px-5 py-2.5 rounded-lg font-bold text-sm flex items-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {savingKey === s.key ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                      {savingKey === s.key ? 'Menyimpan...' : 'Simpan Section Ini'}
                    </button>
                    {msg?.key === s.key && (
                      <span className={msg.ok ? 'text-green-600 text-sm font-medium' : 'text-red-600 text-sm font-medium'}>{msg.text}</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminKontenLanding;
