import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface DetailModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  /** Footer untuk tombol aksi (mis. Setujui / Tolak) */
  footer?: ReactNode;
}

/**
 * Modal detail generik — dipakai halaman admin untuk melihat seluruh isi
 * satu baris data (pendaftaran KIP/PIP, anggota, dll) tanpa memotong teks.
 */
const DetailModal = ({ open, title, subtitle, onClose, children, footer }: DetailModalProps) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-3xl my-8 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-5 md:p-6 border-b border-gray-100 dark:border-zinc-800 shrink-0">
          <div className="min-w-0">
            <h3 className="text-lg md:text-xl font-bold text-gray-800 dark:text-white truncate">{title}</h3>
            {subtitle && (
              <p className="text-xs md:text-sm text-gray-500 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
            aria-label="Tutup"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-5 md:p-6 overflow-y-auto">{children}</div>

        {footer && (
          <div className="p-4 md:p-5 border-t border-gray-100 dark:border-zinc-800 shrink-0 flex flex-wrap items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

/** Baris label–nilai untuk isi modal detail */
export const DetailRow = ({
  label,
  value,
  full = false,
}: {
  label: string;
  value: ReactNode;
  full?: boolean;
}) => (
  <div className={full ? 'sm:col-span-2' : ''}>
    <dt className="text-[11px] uppercase tracking-wider text-gray-400 dark:text-gray-500 font-semibold">
      {label}
    </dt>
    <dd className="text-sm text-gray-800 dark:text-gray-100 mt-1 break-words whitespace-pre-wrap">
      {value === null || value === undefined || value === '' ? (
        <span className="text-gray-400 dark:text-gray-600">—</span>
      ) : (
        value
      )}
    </dd>
  </div>
);

export default DetailModal;
