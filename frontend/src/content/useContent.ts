import { useEffect, useState } from 'react';
import axios from 'axios';
import { DEFAULT_CONTENT } from './defaultContent';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

// --- Cache modul: fetch sekali per sesi ---
let cache: Record<string, any> | null = null;
let inflight: Promise<Record<string, any>> | null = null;
// Pelanggan (komponen ter-mount) agar refetch saat cache diinvalidate
const subscribers = new Set<() => void>();

export function invalidateContentCache() {
  cache = null;
  inflight = null;
  // Beritahu komponen yang masih ter-mount untuk refetch
  subscribers.forEach((fn) => fn());
}

async function fetchContent(): Promise<Record<string, any>> {
  if (cache) return cache;
  if (!inflight) {
    inflight = axios
      .get(`${API_URL}/settings`)
      .then((res) => {
        const map = (res.data || {}) as Record<string, string>;
        const merged: Record<string, any> = { ...DEFAULT_CONTENT };
        for (const k of Object.keys(merged)) {
          if (map[k] !== undefined && map[k] !== null && map[k] !== '') {
            try {
              merged[k] = typeof map[k] === 'string' ? JSON.parse(map[k]) : map[k];
            } catch {
              merged[k] = map[k];
            }
          }
        }
        cache = merged;
        return merged;
      })
      .catch(() => DEFAULT_CONTENT);
  }
  return inflight;
}

/**
 * Hook untuk mengambil seluruh konten CMS landing page.
 * Mengembalikan gabungan DEFAULT_CONTENT + nilai tersimpan di database.
 */
export function useContent(): Record<string, any> {
  const [content, setContent] = useState<Record<string, any>>(DEFAULT_CONTENT);

  useEffect(() => {
    let mounted = true;
    const load = () =>
      fetchContent().then((c) => {
        if (mounted) setContent(c);
      });
    load();
    subscribers.add(load);
    return () => {
      mounted = false;
      subscribers.delete(load);
    };
  }, []);

  return content;
}

/** Ambil section "cms_xxx" dengan fallback ke default jika belum di-set */
export function section(content: Record<string, any>, key: string): any {
  return content[key] !== undefined ? content[key] : DEFAULT_CONTENT[key];
}

/** Simpan section dari dasbor admin (dipanggil di AdminKontenLanding) */
export async function saveContentSection(key: string, value: any, token: string): Promise<void> {
  await axios.put(
    `${API_URL}/settings`,
    { [key]: JSON.stringify(value) },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  invalidateContentCache();
}

export { DEFAULT_CONTENT };
