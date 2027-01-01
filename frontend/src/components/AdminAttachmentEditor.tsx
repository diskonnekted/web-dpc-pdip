import { useRef, useState } from 'react';
import { Upload, Trash2, Loader2, FileText, Image as ImageIcon } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export interface DocItem {
  url: string;
  name: string;
}

interface Props {
  /** Folder upload di backend: "kippip" atau "members" */
  folder: 'kippip' | 'members';
  selfPhotoUrl: string | null;
  ktpPhotoUrl: string | null;
  supportingDocs: DocItem[];
  disabled?: boolean;
  /** Dipanggil setiap kali admin mengganti/menghapus lampiran */
  onChange: (patch: {
    selfPhotoUrl?: string | null;
    ktpPhotoUrl?: string | null;
    supportingDocs?: DocItem[];
  }) => void;
}

const ACCEPT_IMAGE = 'image/jpeg,image/png,image/webp';
const ACCEPT_DOC = 'image/jpeg,image/png,image/webp,application/pdf,.doc,.docx';
const MAX_MB = 5;

/**
 * Editor lampiran untuk data pendaftaran LAMA di modal detail admin.
 * Admin bisa mengunggah foto diri, foto KTP, dan dokumen pendukung —
 * file diupload ke endpoint publik (sudah ada) lalu URL-nya disimpan ke record.
 */
const AdminAttachmentEditor = ({
  folder,
  selfPhotoUrl,
  ktpPhotoUrl,
  supportingDocs,
  disabled = false,
  onChange,
}: Props) => {
  const [busy, setBusy] = useState<'self' | 'ktp' | 'doc' | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const selfRef = useRef<HTMLInputElement>(null);
  const ktpRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);

  const uploadOne = async (field: 'self' | 'ktp', file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_URL}/api/${folder}/upload/${field}`, {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) {
      let msg = 'Gagal mengunggah file.';
      try {
        const j = await res.json();
        if (j?.error) msg = j.error;
      } catch {
        /* ignore */
      }
      throw new Error(msg);
    }
    const { url } = await res.json();
    onChange(field === 'self' ? { selfPhotoUrl: url } : { ktpPhotoUrl: url });
  };

  const uploadDocs = async (files: File[]) => {
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    const res = await fetch(`${API_URL}/api/${folder}/upload/doc`, {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) {
      let msg = 'Gagal mengunggah dokumen.';
      try {
        const j = await res.json();
        if (j?.error) msg = j.error;
      } catch {
        /* ignore */
      }
      throw new Error(msg);
    }
    const j = await res.json();
    const added: DocItem[] = (j.files || []).map((f: any) => ({ url: f.url, name: f.name }));
    onChange({ supportingDocs: [...supportingDocs, ...added] });
  };

  const guard = (files: File[]): string | null => {
    for (const f of files) {
      if (f.size > MAX_MB * 1024 * 1024) return `Ukuran file maksimal ${MAX_MB} MB (${f.name}).`;
    }
    return null;
  };

  const handlePick = async (field: 'self' | 'ktp', file?: File | null) => {
    if (!file) return;
    const bad = guard([file]);
    if (bad) { setErr(bad); return; }
    setErr(null);
    setBusy(field);
    try {
      await uploadOne(field, file);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Gagal mengunggah file.');
    } finally {
      setBusy(null);
      // reset input agar bisa pilih file yang sama lagi
      if (field === 'self' && selfRef.current) selfRef.current.value = '';
      if (field === 'ktp' && ktpRef.current) ktpRef.current.value = '';
    }
  };

  const handlePickDocs = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const arr = Array.from(files);
    const bad = guard(arr);
    if (bad) { setErr(bad); return; }
    setErr(null);
    setBusy('doc');
    try {
      await uploadDocs(arr);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Gagal mengunggah dokumen.');
    } finally {
      setBusy(null);
      if (docRef.current) docRef.current.value = '';
    }
  };

  const removeDoc = (idx: number) => {
    onChange({ supportingDocs: supportingDocs.filter((_, i) => i !== idx) });
  };

  const box =
    'relative rounded-lg border-2 border-dashed border-gray-300 dark:border-zinc-700 ' +
    'hover:border-brand-red/50 transition flex flex-col items-center justify-center ' +
    'bg-gray-50 dark:bg-zinc-800/50 cursor-pointer overflow-hidden';

  return (
    <div className="mt-6">
      <h4 className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-2 flex items-center gap-2">
        Lampiran (foto & dokumen)
        {busy && <Loader2 size={12} className="animate-spin text-brand-red" />}
      </h4>

      <p className="text-xs text-gray-500 mb-3">
        Unggah atau ganti lampiran untuk pendaftaran ini. Maks. {MAX_MB} MB per file
        (JPG/PNG/WebP; dokumen juga PDF/DOC/DOCX).
      </p>

      {err && (
        <p className="text-xs text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2 mb-3">
          {err}
        </p>
      )}

      <div className="flex flex-wrap gap-4">
        {/* Foto Diri */}
        <div className="w-28">
          <div className={`${box} w-28 h-28`}>
            {selfPhotoUrl ? (
              <img src={selfPhotoUrl} alt="Foto Diri" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon size={22} className="text-gray-300 dark:text-zinc-600" />
            )}
            {!disabled && (
              <button
                type="button"
                onClick={() => selfRef.current?.click()}
                disabled={busy === 'self'}
                className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 hover:opacity-100 transition text-white text-[11px] font-semibold"
                title="Unggah / ganti foto diri"
              >
                {busy === 'self' ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
              </button>
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-1 text-center">
            Foto Diri {!selfPhotoUrl && <span className="text-amber-600">(kosong)</span>}
          </p>
          <input
            ref={selfRef}
            type="file"
            accept={ACCEPT_IMAGE}
            className="hidden"
            onChange={(e) => handlePick('self', e.target.files?.[0])}
          />
        </div>

        {/* Foto KTP */}
        <div className="w-44">
          <div className={`${box} w-44 h-28`}>
            {ktpPhotoUrl ? (
              <img src={ktpPhotoUrl} alt="Foto KTP" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon size={22} className="text-gray-300 dark:text-zinc-600" />
            )}
            {!disabled && (
              <button
                type="button"
                onClick={() => ktpRef.current?.click()}
                disabled={busy === 'ktp'}
                className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 hover:opacity-100 transition text-white text-[11px] font-semibold"
                title="Unggah / ganti foto KTP"
              >
                {busy === 'ktp' ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
              </button>
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-1 text-center">
            Foto KTP {!ktpPhotoUrl && <span className="text-amber-600">(kosong)</span>}
          </p>
          <input
            ref={ktpRef}
            type="file"
            accept={ACCEPT_IMAGE}
            className="hidden"
            onChange={(e) => handlePick('ktp', e.target.files?.[0])}
          />
        </div>
      </div>

      {/* Dokumen pendukung */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-gray-500">
            Dokumen Pendukung ({supportingDocs.length})
          </span>
          {!disabled && (
            <>
              <button
                type="button"
                onClick={() => docRef.current?.click()}
                disabled={busy === 'doc'}
                className="flex items-center gap-1.5 text-xs font-semibold text-brand-red hover:underline disabled:opacity-60"
              >
                {busy === 'doc' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Upload size={14} />
                )}
                Tambah dokumen
              </button>
              <input
                ref={docRef}
                type="file"
                multiple
                accept={ACCEPT_DOC}
                className="hidden"
                onChange={(e) => handlePickDocs(e.target.files)}
              />
            </>
          )}
        </div>

        {supportingDocs.length === 0 ? (
          <p className="text-xs text-amber-600 dark:text-amber-500 flex items-center gap-1.5">
            <FileText size={13} /> Belum ada dokumen pendukung.
          </p>
        ) : (
          <ul className="space-y-2">
            {supportingDocs.map((d, i) => (
              <li
                key={d.url + i}
                className="flex items-center gap-2 text-sm bg-gray-50 dark:bg-zinc-800 rounded-lg px-3 py-2 border border-gray-100 dark:border-zinc-700"
              >
                <FileText size={14} className="text-gray-400 shrink-0" />
                <a
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 truncate text-brand-red hover:underline"
                  title={d.name}
                >
                  {d.name || `Dokumen ${i + 1}`}
                </a>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => removeDoc(i)}
                    title="Hapus dokumen"
                    className="text-gray-400 hover:text-red-600 transition"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AdminAttachmentEditor;
