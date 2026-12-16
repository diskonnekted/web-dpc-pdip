import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Users, Info, Loader2, AlertTriangle } from 'lucide-react';

// GeoJSON resmi batas kecamatan & desa (WADMKC / Nama_Desa_ / Kecamatan),
// koordinat lon/lat nyata. Beberapa fitur berupa GeometryCollection.
interface GeoFeature {
  properties: Record<string, unknown>;
  geometry: { type: string; coordinates?: unknown; geometries?: { type: string; coordinates?: unknown }[] };
}

interface MapItem {
  key: string; // nama normalisasi untuk grouping
  nama: string; // nama tampil
  kec?: string; // kecamatan induk (untuk desa)
  path: string; // path SVG
  count: number; // angka DUMMY
}

// Angka anggota DUMMY (demo) — hash deterministik dari nama agar stabil
const dummyCount = (s: string) => {
  let x = 7;
  for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) % 100000;
  return 20 + (x % 220);
};

const W = 800; // lebar viewBox tetap
const EPS = 1.1; // ambang penyederhanaan titik (px)

type Ring = number[][]; // [[lon,lat,z], ...]

// kumpulkan semua ring (Polygon / MultiPolygon / GeometryCollection)
const ringsOf = (g: GeoFeature['geometry']): Ring[] => {
  const out: Ring[] = [];
  const pushPoly = (c: unknown) => {
    for (const r of c as unknown[]) out.push(r as Ring);
  };
  if (g.type === 'Polygon') pushPoly(g.coordinates);
  else if (g.type === 'MultiPolygon') for (const p of g.coordinates as unknown[]) pushPoly(p);
  else if (g.type === 'GeometryCollection' && g.geometries) {
    for (const sg of g.geometries) {
      if (sg.type === 'Polygon') pushPoly(sg.coordinates);
      else if (sg.type === 'MultiPolygon') for (const p of sg.coordinates as unknown[]) pushPoly(p);
    }
  }
  return out;
};

const normalizeKec = (s: string) =>
  s.replace(/^kec\.?\s*/i, '').trim().toLowerCase().replace(/\s+/g, '');

const cleanDesa = (s: string) => s.replace(/^desa\s+/i, '').trim();

// warna 5 kelas — ambang dihitung dinamis dari min/max mode aktif
const SHADES = ['#fee2e2', '#fca5a5', '#ef4444', '#dc2626', '#991b1b'];
const colorOf = (n: number, min: number, max: number) => {
  const span = max - min || 1;
  const idx = Math.min(4, Math.floor(((n - min) / span) * 5));
  return SHADES[idx];
};

const PetaAnggota = () => {
  const [geoKec, setGeoKec] = useState<GeoFeature[] | null>(null);
  const [geoDesa, setGeoDesa] = useState<GeoFeature[] | null>(null);
  const [mode, setMode] = useState<'kecamatan' | 'desa'>('kecamatan');
  const [error, setError] = useState<string | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number; nama: string; kec?: string; count: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([
      fetch('/peta_kecamatan.geojson').then((r) => (r.ok ? r.json() : Promise.reject(new Error('kecamatan ' + r.status)))),
      fetch('/peta_desa.geojson').then((r) => (r.ok ? r.json() : Promise.reject(new Error('desa ' + r.status)))),
    ])
      .then(([k, d]: [{ features: GeoFeature[] }, { features: GeoFeature[] }]) => {
        setGeoKec(k.features);
        setGeoDesa(d.features);
      })
      .catch((e) => setError('Gagal memuat data peta: ' + e.message));
  }, []);

  // jumlah dummy per desa, dikelompokkan ke kecamatan induknya
  const desaCounts = useMemo(() => {
    const byKec = new Map<string, { total: number }>();
    const items: { key: string; nama: string; count: number }[] = [];
    for (const f of geoDesa ?? []) {
      const nama = cleanDesa(String(f.properties?.Nama_Desa_ ?? ''));
      const kec = String(f.properties?.Kecamatan ?? '');
      const key = normalizeKec(kec);
      const n = dummyCount(nama);
      items.push({ key, nama, count: n });
      const cur = byKec.get(key) ?? { total: 0 };
      cur.total += n;
      byKec.set(key, cur);
    }
    return { items, byKec };
  }, [geoDesa]);

  // proyeksi equirectangular konsisten utk kedua file
  const proj = useMemo(() => {
    let minX = 999, maxX = -999, minY = 999, maxY = -999;
    const walk = (c: unknown) => {
      if (typeof (c as number[])[0] === 'number') {
        const p = c as number[];
        if (p[0] < minX) minX = p[0];
        if (p[0] > maxX) maxX = p[0];
        if (p[1] < minY) minY = p[1];
        if (p[1] > maxY) maxY = p[1];
      } else (c as unknown[]).forEach(walk);
    };
    for (const f of [...(geoKec ?? []), ...(geoDesa ?? [])]) if (f.geometry) ringsOf(f.geometry).forEach(walk);
    const cosLat = Math.cos(((minY + maxY) / 2) * (Math.PI / 180));
    const k = W / ((maxX - minX) * cosLat); // px per derajat
    return { minX, minY, maxY, k, H: Math.round((maxY - minY) * k) };
  }, [geoKec, geoDesa]);

  const buildItems = (features: GeoFeature[], isDesa: boolean): MapItem[] =>
    features.map((f) => {
      const raw = isDesa ? String(f.properties?.Nama_Desa_ ?? '') : String(f.properties?.WADMKC ?? '');
      const nama = isDesa ? cleanDesa(raw) : raw;
      const key = isDesa ? normalizeKec(String(f.properties?.Kecamatan ?? '')) : normalizeKec(raw);
      const count = isDesa ? dummyCount(nama) : desaCounts.byKec.get(key)?.total ?? dummyCount(nama);
      // path: dekimasi radial sederhana agar ringan
      let path = '';
      for (const ring of ringsOf(f.geometry)) {
        let lastX = -1e9, lastY = -1e9;
        const pts: string[] = [];
        const n = ring.length;
        ring.forEach((p, i) => {
          if (!p || typeof p[0] !== 'number' || typeof p[1] !== 'number') return;
          const x = (p[0] - proj.minX) * proj.k * Math.cos(((proj.minY + proj.maxY) / 2) * (Math.PI / 180));
          const y = proj.H - (p[1] - proj.minY) * proj.k;
          if (i === 0 || i === n - 1 || Math.hypot(x - lastX, y - lastY) >= EPS) {
            pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
            lastX = x; lastY = y;
          }
        });
        if (pts.length > 2) path += `M${pts.join('L')}Z`;
      }
      return { key, nama, kec: isDesa ? nama : undefined, path, count };
    });

  const items = useMemo(() => {
    if (!proj.H) return [];
    return mode === 'kecamatan' ? buildItems(geoKec ?? [], false) : buildItems(geoDesa ?? [], true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, geoKec, geoDesa, proj, desaCounts]);

  const bounds = useMemo(() => {
    const vals = items.map((i) => i.count);
    return { min: Math.min(...vals, 0), max: Math.max(...vals, 1) };
  }, [items]);

  const top = useMemo(() => [...items].sort((a, b) => b.count - a.count).slice(0, 6), [items]);
  const total = useMemo(() => items.reduce((s, i) => s + i.count, 0), [items]);

  const labelFor = (min: number, max: number, i: number) => {
    const span = max - min;
    const step = span / 5;
    const lo = Math.round(min + i * step);
    const hi = i === 4 ? '' : '–' + Math.round(min + (i + 1) * step);
    return `${lo}${hi}${i === 4 ? '+' : ''}`;
  };

  const onMove = (e: React.MouseEvent, it: MapItem) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box) return;
    setHover({ x: e.clientX - box.left, y: e.clientY - box.top, nama: it.nama, kec: mode === 'desa' ? undefined : it.nama, count: it.count });
  };

  if (error) {
    return (
      <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-8 text-center">
        <AlertTriangle size={28} className="mx-auto text-amber-500 mb-2" />
        <p className="text-sm text-gray-600 dark:text-gray-300">{error}</p>
      </div>
    );
  }

  if (!geoKec || !geoDesa) {
    return (
      <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-8 text-center">
        <Loader2 size={28} className="mx-auto text-brand-red animate-spin mb-2" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Memuat peta wilayah Banjarnegara…</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
        <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <MapPin size={18} className="text-brand-red" /> Pemetaan Anggota Partai
        </h2>
        <div className="flex bg-gray-100 dark:bg-zinc-700 rounded-lg p-1">
          {(['kecamatan', 'desa'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition ${
                mode === m ? 'bg-brand-red text-white shadow' : 'text-gray-600 dark:text-gray-300 hover:text-brand-red'
              }`}
            >
              Per {m}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2 mt-2 mb-4 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg px-3 py-2">
        <Info size={14} className="shrink-0 mt-0.5" />
        <span>
          <strong>Peta dummy</strong> — angka pada peta merupakan data simulasi untuk keperluan demo, bukan data anggota asli.
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* peta */}
        <div ref={boxRef} className="relative xl:col-span-2">
          <svg viewBox={`0 0 ${W} ${proj.H}`} className="w-full h-auto select-none" role="img" aria-label="Peta anggota per wilayah">
            {items.map((it) => (
              <path
                key={it.key + it.nama}
                d={it.path}
                fill={colorOf(it.count, bounds.min, bounds.max)}
                fillRule="evenodd"
                stroke="#7f1d1d"
                strokeWidth={mode === 'desa' ? 0.4 : 0.8}
                className="transition-opacity duration-150 cursor-pointer"
                opacity={hover ? (hover.nama === (it.kec ?? it.nama) ? 1 : 0.75) : 0.92}
                onMouseMove={(e) => onMove(e, it)}
                onMouseEnter={(e) => onMove(e, it)}
                onMouseLeave={() => setHover(null)}
              />
            ))}
          </svg>

          {hover && (
            <div
              className="absolute z-20 pointer-events-none bg-gray-900/95 text-white text-xs rounded-lg px-3 py-2 shadow-xl"
              style={{ left: Math.min(hover.x + 12, (boxRef.current?.clientWidth ?? 999) - 190), top: hover.y - 12 }}
            >
              <p className="font-semibold">{hover.nama}</p>
              {mode === 'desa' && <p className="text-gray-300 -mt-0.5">Kecamatan induk</p>}
              <p className="text-brand-gold font-bold mt-1 flex items-center gap-1">
                <Users size={11} /> {hover.count} anggota (dummy)
              </p>
            </div>
          )}

          {/* legenda */}
          <div className="flex flex-wrap items-center gap-2 mt-4 text-xs text-gray-600 dark:text-gray-300">
            <span className="font-semibold">Jumlah anggota:</span>
            {SHADES.map((c, i) => (
              <span key={c} className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded" style={{ background: c }} />
                {labelFor(bounds.min, bounds.max, i)}
              </span>
            ))}
          </div>
        </div>

        {/* daftar teratas */}
        <div>
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-1.5">
            <Users size={15} className="text-brand-red" /> {mode === 'kecamatan' ? '6 Kecamatan' : '6 Desa'} Terbanyak
          </p>
          <div className="space-y-2.5">
            {top.map((it, i) => (
              <div key={it.key + it.nama} className="group">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                    <span className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                      i === 0 ? 'bg-brand-red text-white' : 'bg-gray-100 dark:bg-zinc-700 text-gray-500 dark:text-gray-300'
                    }`}>{i + 1}</span>
                    {it.nama}
                  </span>
                  <span className="font-bold text-gray-800 dark:text-white">{it.count}</span>
                </div>
                <div className="h-1.5 ml-7 rounded-full bg-gray-100 dark:bg-zinc-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-400 to-brand-red transition-all duration-700"
                    style={{ width: `${Math.max(4, (it.count / (top[0]?.count || 1)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-zinc-700 text-xs text-gray-500 dark:text-gray-400">
            Total simulasi: <span className="font-bold text-brand-red dark:text-red-400">{total.toLocaleString('id-ID')}</span> anggota
            <span className="block mt-0.5">{mode === 'kecamatan' ? '20 kecamatan' : '278 desa'} — Kabupaten Banjarnegara</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PetaAnggota;
