import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { Plus, Edit, Trash2, X, RefreshCw, Eye, ImageUp, Loader2, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import RichTextEditor, { uploadImageFile } from '../../components/RichTextEditor';

// Konfigurasi API
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

interface Article {
  id: number;
  title: string;
  slug: string;
  content: string;
  category: string;
  imageUrl: string | null;
  tags: string | null;
  isPublished: boolean;
  views: number;
  createdAt: string;
}

interface Category {
  id: number;
  name: string;
  slug: string;
}

const emptyForm = { title: '', category: '', content: '', imageUrl: '', isPublished: true };

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}` });

const AdminBerita = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form state
  const [formData, setFormData] = useState(emptyForm);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Upload cover state
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Kategori berita
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  const fetchArticles = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/articles`);
      setArticles(response.data);
    } catch (error) {
      console.error('Error fetching articles:', error);
      alert('Gagal mengambil data berita.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API_URL}/categories`);
      setCategories(response.data);
      setFormData(prev => (prev.category ? prev : { ...prev, category: response.data[0]?.name || '' }));
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  useEffect(() => {
    fetchArticles();
    fetchCategories();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // ===== Upload Cover =====
  const handleCoverFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('File harus berupa gambar (JPG, PNG, WebP, GIF).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran gambar maksimal 2 MB.');
      return;
    }
    setIsUploadingCover(true);
    try {
      const url = await uploadImageFile(file);
      setFormData(prev => ({ ...prev, imageUrl: url }));
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Gagal mengunggah cover.';
      alert(msg);
    } finally {
      setIsUploadingCover(false);
    }
  }, []);

  const handleCoverDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingCover(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleCoverFile(file);
  };

  // ===== Tagar =====
  const addTag = () => {
    const value = tagInput.trim().replace(/^#/, '').replace(/\s+/g, '-').toLowerCase();
    if (value && !tags.includes(value)) {
      setTags(prev => [...prev, value]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags(prev => prev.slice(0, -1));
    }
  };

  // ===== Kategori =====
  const addCategory = async () => {
    const name = newCategory.trim();
    if (!name || isAddingCategory) return;
    setIsAddingCategory(true);
    try {
      const res = await axios.post(`${API_URL}/categories`, { name }, { headers: authHeaders() });
      setCategories(prev => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)));
      setFormData(prev => ({ ...prev, category: res.data.name }));
      setNewCategory('');
    } catch (error: any) {
      alert(error?.response?.data?.error || 'Gagal menambah kategori.');
    } finally {
      setIsAddingCategory(false);
    }
  };

  const deleteCategory = async (cat: Category) => {
    if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
    try {
      await axios.delete(`${API_URL}/categories/${cat.id}`, { headers: authHeaders() });
      setCategories(prev => prev.filter(c => c.id !== cat.id));
      if (formData.category === cat.name) {
        setFormData(prev => ({ ...prev, category: '' }));
      }
    } catch (error: any) {
      alert(error?.response?.data?.error || 'Gagal menghapus kategori.');
    }
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setTags([]);
    setTagInput('');
    setEditingId(null);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (article: Article) => {
    setFormData({
      title: article.title,
      category: article.category,
      content: article.content,
      imageUrl: article.imageUrl || '',
      isPublished: article.isPublished,
    });
    setTags(article.tags ? article.tags.split(',').map(t => t.trim()).filter(Boolean) : []);
    setTagInput('');
    setEditingId(article.id);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.content || formData.content === '<p></p>') {
      alert('Konten berita tidak boleh kosong.');
      return;
    }
    setIsSubmitting(true);
    try {
      if (editingId !== null) {
        await axios.put(`${API_URL}/articles/${editingId}`, {
          ...formData,
          tags: tags.join(','),
        }, { headers: authHeaders() });
      } else {
        await axios.post(`${API_URL}/articles`, {
          ...formData,
          tags: tags.join(','),
        }, { headers: authHeaders() });
      }
      setIsModalOpen(false);
      resetForm();
      fetchArticles(); // Refresh data
    } catch (error) {
      console.error('Error saving article:', error);
      alert('Gagal menyimpan berita.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus berita ini?')) {
      try {
        await axios.delete(`${API_URL}/articles/${id}`, { headers: authHeaders() });
        fetchArticles(); // Refresh data
      } catch (error) {
        console.error('Error deleting article:', error);
        alert('Gagal menghapus berita.');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Kelola Kabar Banteng</h2>
          <p className="text-gray-500 text-sm mt-1">Manajemen publikasi berita dan artikel website.</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={fetchArticles}
            className="p-2 border border-gray-200 dark:border-zinc-700 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-700 transition-colors text-gray-600 dark:text-gray-300"
            title="Refresh Data"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center space-x-2 bg-brand-red hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Plus size={20} />
            <span>Tulis Berita</span>
          </button>
        </div>
      </div>

      {/* Tabel Berita */}
      <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-zinc-900 dark:text-gray-400 border-b border-gray-200 dark:border-zinc-700">
              <tr>
                <th scope="col" className="px-6 py-4">Judul Artikel</th>
                <th scope="col" className="px-6 py-4">Kategori</th>
                <th scope="col" className="px-6 py-4">Tanggal Dibuat</th>
                <th scope="col" className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500">Memuat data...</td>
                </tr>
              ) : articles.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500">Belum ada berita yang dipublikasikan.</td>
                </tr>
              ) : (
                articles.map((article) => (
                  <tr key={article.id} className="border-b border-gray-100 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-700/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white max-w-xs truncate">
                      {article.title}
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-red-100 text-red-800 text-xs font-semibold px-2.5 py-0.5 rounded dark:bg-red-900/30 dark:text-red-300 border border-red-200 dark:border-red-800/50">
                        {article.category}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {new Date(article.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}
                      <span className="block text-xs text-gray-400 mt-0.5">{article.views || 0} dibaca</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => window.open(`/kabar/${article.slug}`, '_blank')}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          title="Lihat di halaman publik"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          onClick={() => openEditModal(article)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded-md transition-colors"
                          title="Edit berita"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(article.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="Hapus"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-3xl my-8 flex flex-col max-h-[90vh]"
            >
              <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-zinc-800 shrink-0">
                <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                  {editingId !== null ? 'Edit Berita' : 'Tulis Berita Baru'}
                </h3>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto">
                <form id="article-form" onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Judul Artikel</label>
                    <input
                      type="text"
                      name="title"
                      required
                      value={formData.title}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 border border-gray-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-brand-red focus:border-brand-red bg-white dark:bg-zinc-800 text-gray-900 dark:text-white"
                      placeholder="Masukkan judul berita yang menarik"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kategori</label>
                      <select
                        name="category"
                        required
                        value={formData.category}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-brand-red focus:border-brand-red bg-white dark:bg-zinc-800 text-gray-900 dark:text-white"
                      >
                        <option value="" disabled>Pilih kategori…</option>
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.name}>{cat.name}</option>
                        ))}
                      </select>
                      {/* Tambah kategori baru langsung dari form */}
                      <div className="flex gap-2 mt-2">
                        <input
                          type="text"
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCategory(); } }}
                          className="flex-1 min-w-0 px-3 py-1.5 text-sm border border-gray-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-brand-red focus:border-brand-red bg-white dark:bg-zinc-800 text-gray-900 dark:text-white"
                          placeholder="Kategori baru…"
                        />
                        <button
                          type="button"
                          onClick={addCategory}
                          disabled={isAddingCategory || !newCategory.trim()}
                          className="px-3 py-1.5 text-sm bg-gray-800 dark:bg-zinc-700 text-white rounded-lg hover:bg-brand-red transition-colors flex items-center gap-1 disabled:opacity-50"
                          title="Tambah kategori baru"
                        >
                          {isAddingCategory ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={14} />}
                          Tambah
                        </button>
                      </div>
                      {/* Daftar kategori: hapus yang tak terpakai */}
                      {categories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {categories.map(cat => (
                            <span
                              key={cat.id}
                              className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${
                                formData.category === cat.name
                                  ? 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/50'
                                  : 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-zinc-800 dark:text-gray-400 dark:border-zinc-700'
                              }`}
                            >
                              {cat.name}
                              <button
                                type="button"
                                onClick={() => deleteCategory(cat)}
                                className="hover:text-red-700 dark:hover:text-red-300"
                                title={`Hapus kategori ${cat.name}`}
                              >
                                <X size={11} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Tagar / Tag */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        <span className="inline-flex items-center gap-1"><Tag size={13} /> Tagar / Tag</span>
                      </label>
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-700 rounded-lg focus-within:ring-2 focus-within:ring-brand-red focus-within:border-brand-red bg-white dark:bg-zinc-800 flex flex-wrap gap-1.5 items-center">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 text-xs font-medium px-2 py-0.5 rounded-full border border-red-200 dark:border-red-800/50"
                          >
                            #{tag}
                            <button
                              type="button"
                              onClick={() => setTags(prev => prev.filter(t => t !== tag))}
                              className="hover:text-red-900 dark:hover:text-red-100"
                              title={`Hapus tagar ${tag}`}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                        <input
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={handleTagKeyDown}
                          onBlur={addTag}
                          className="flex-1 min-w-[120px] bg-transparent outline-none text-sm text-gray-900 dark:text-white py-0.5"
                          placeholder={tags.length === 0 ? 'Ketik tagar lalu tekan Enter…' : 'Tambah tagar…'}
                        />
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Tekan Enter atau koma untuk menambah tagar.</p>
                    </div>
                  </div>

                  {/* Upload Foto Cover */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Foto Cover</label>
                    {formData.imageUrl ? (
                      <div className="relative rounded-lg border border-gray-200 dark:border-zinc-700 overflow-hidden group">
                        <img src={formData.imageUrl} alt="Preview cover" className="w-full h-48 object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => coverInputRef.current?.click()}
                            className="px-3 py-1.5 text-sm bg-white text-gray-800 rounded-lg hover:bg-gray-100 flex items-center gap-1.5"
                          >
                            <ImageUp size={16} /> Ganti
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, imageUrl: '' }))}
                            className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-1.5"
                          >
                            <X size={16} /> Hapus
                          </button>
                        </div>
                        {isUploadingCover && (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                            <Loader2 size={28} className="animate-spin text-white" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        onDragOver={(e) => { e.preventDefault(); setIsDraggingCover(true); }}
                        onDragLeave={() => setIsDraggingCover(false)}
                        onDrop={handleCoverDrop}
                        className={`w-full h-32 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors ${
                          isDraggingCover
                            ? 'border-brand-red bg-red-50 dark:bg-red-900/20'
                            : 'border-gray-300 dark:border-zinc-700 hover:border-brand-red hover:bg-gray-50 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {isUploadingCover ? (
                          <>
                            <Loader2 size={24} className="animate-spin text-gray-400" />
                            <span className="text-sm text-gray-500">Mengunggah...</span>
                          </>
                        ) : (
                          <>
                            <ImageUp size={24} className="text-gray-400" />
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                              Klik atau tarik-lepas gambar cover di sini
                            </span>
                            <span className="text-xs text-gray-400">JPG, PNG, WebP, GIF · maks 2 MB</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Konten WYSIWYG + Foto Sisipan */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Konten Berita</label>
                    <RichTextEditor
                      content={formData.content}
                      onChange={(html) => setFormData(prev => ({ ...prev, content: html }))}
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      Gunakan tombol gambar di toolbar untuk menyisipkan foto. Bisa juga drag &amp; drop atau paste gambar langsung ke editor.
                    </p>
                  </div>

                  {/* Status publikasi: draft vs terbit */}
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.isPublished}
                      onChange={(e) => setFormData(prev => ({ ...prev, isPublished: e.target.checked }))}
                      className="w-4 h-4 accent-brand-red cursor-pointer"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Terbitkan berita ini (nonaktifkan untuk simpan sebagai draft)
                    </span>
                  </label>
                </form>
              </div>

              <div className="p-6 border-t border-gray-100 dark:border-zinc-800 flex justify-end space-x-3 shrink-0">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none dark:bg-zinc-800 dark:text-gray-300 dark:border-zinc-600 dark:hover:bg-zinc-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  form="article-form"
                  disabled={isSubmitting || isUploadingCover}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-brand-red hover:bg-red-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 flex items-center transition-colors disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw size={16} className="animate-spin mr-2" />
                      Menyimpan...
                    </>
                  ) : (
                    editingId !== null ? 'Simpan Perubahan' : 'Publikasikan'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Input file cover (tersembunyi) */}
      <input
        ref={coverInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleCoverFile(file);
          e.target.value = '';
        }}
      />
    </div>
  );
};

export default AdminBerita;
