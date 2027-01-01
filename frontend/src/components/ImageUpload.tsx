import React, { useRef, useState } from 'react';
import { ImageUp, Loader2, X } from 'lucide-react';
import { uploadImageFile } from './RichTextEditor';

interface ImageUploadProps {
  /** URL/path gambar saat ini (kosong = belum ada) */
  value: string;
  /** Dipanggil dengan URL baru saat berhasil upload, atau '' saat dihapus */
  onChange: (url: string) => void;
  /** Kelas tinggi untuk preview, default h-40 */
  previewClass?: string;
}

/**
 * Form upload gambar (klik / drag-drop) dengan preview, Ganti, dan Hapus.
 * Upload dikirim ke POST /api/upload (multipart) dengan token admin.
 */
const ImageUpload: React.FC<ImageUploadProps> = ({ value, onChange, previewClass = 'h-40' }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file: File) => {
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG, PNG, WebP, GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      onChange(url);
    } catch (err: any) {
      const status = err?.response?.status;
      setError(
        status === 401
          ? 'Sesi admin habis — silakan login ulang.'
          : err?.response?.data?.error || 'Gagal mengunggah gambar.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div>
      {value ? (
        <div className="relative rounded-lg border border-gray-200 dark:border-zinc-700 overflow-hidden group">
          <img src={value} alt="Preview" className={`w-full ${previewClass} object-cover`} />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 text-sm bg-white text-gray-800 rounded-lg hover:bg-gray-100 flex items-center gap-1.5"
            >
              <ImageUp size={16} /> Ganti
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-1.5"
            >
              <X size={16} /> Hapus
            </button>
          </div>
          {uploading && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <Loader2 size={28} className="animate-spin text-white" />
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`w-full h-32 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors ${
            dragging
              ? 'border-brand-red bg-red-50 dark:bg-red-900/20'
              : 'border-gray-300 dark:border-zinc-700 hover:border-brand-red hover:bg-gray-50 dark:hover:bg-zinc-800'
          }`}
        >
          {uploading ? (
            <>
              <Loader2 size={24} className="animate-spin text-gray-400" />
              <span className="text-sm text-gray-500">Mengunggah...</span>
            </>
          ) : (
            <>
              <ImageUp size={24} className="text-gray-400" />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Klik atau tarik-lepas gambar di sini
              </span>
              <span className="text-xs text-gray-400">JPG, PNG, WebP, GIF · maks 5 MB</span>
            </>
          )}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />
      {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
    </div>
  );
};

export default ImageUpload;
