/**
 * Utilitas export Excel (.xlsx) tanpa dependensi eksternal.
 *
 * Membuat file SpreadsheetML (Office Open XML) minimal namun valid:
 *  - Sheet tunggal, header tebal dengan latar putih-merah (opsional),
 *  - Auto-filter + baris header dibekukan (freeze pane),
 *  - Lebar kolom otomatis mengikuti panjang isi,
 *  - Seluruh nilai selalu string (aman untuk NIK/NISN/no. HP agar nol di depan tidak hilang).
 *
 * ZIP dibangun dengan metode "stored" (tanpa kompresi) + CRC32 manual karena
 * tidak memakai library seperti JSZip / xlsx.
 */

export interface ExcelColumn<T> {
  header: string;
  /** Ambil nilai sel dari baris data */
  value: (row: T) => string | number | null | undefined;
}

const ENC = new TextEncoder();

/* ----------------------------- CRC32 ----------------------------- */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/* ----------------------------- ZIP (stored) ----------------------------- */
interface ZipEntry {
  name: string;
  data: Uint8Array;
}

/**
 * Menyusun ZIP tanpa kompresi (method 0 = stored).
 * Semua entry ditulis berurutan, diikuti central directory, lalu End Of Central Directory.
 */
function buildZip(entries: ZipEntry[]): Uint8Array {
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  const put16 = (buf: Uint8Array, pos: number, v: number) => {
    buf[pos] = v & 0xff;
    buf[pos + 1] = (v >>> 8) & 0xff;
  };
  const put32 = (buf: Uint8Array, pos: number, v: number) => {
    buf[pos] = v & 0xff;
    buf[pos + 1] = (v >>> 8) & 0xff;
    buf[pos + 2] = (v >>> 16) & 0xff;
    buf[pos + 3] = (v >>> 24) & 0xff;
  };

  const dosTime = 0x0000; // 00:00:00
  const dosDate = 0x2821; // 2000-01-01 (aman, tidak bergantung tanggal sistem)

  for (const entry of entries) {
    const nameBytes = ENC.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    // Local file header (30 byte + nama)
    const local = new Uint8Array(30 + nameBytes.length);
    put32(local, 0, 0x04034b50); // signature
    put16(local, 4, 20); // version needed
    put16(local, 6, 0x0800); // flag: UTF-8
    put16(local, 8, 0); // method: stored
    put16(local, 10, dosTime);
    put16(local, 12, dosDate);
    put32(local, 14, crc);
    put32(local, 18, size); // compressed
    put32(local, 22, size); // uncompressed
    put16(local, 26, nameBytes.length);
    put16(local, 28, 0); // extra length
    local.set(nameBytes, 30);

    chunks.push(local, entry.data);

    // Central directory header (46 byte + nama)
    const cd = new Uint8Array(46 + nameBytes.length);
    put32(cd, 0, 0x02014b50);
    put16(cd, 4, 20); // version made by
    put16(cd, 6, 20); // version needed
    put16(cd, 8, 0x0800);
    put16(cd, 10, 0);
    put16(cd, 12, dosTime);
    put16(cd, 14, dosDate);
    put32(cd, 16, crc);
    put32(cd, 20, size);
    put32(cd, 24, size);
    put16(cd, 28, nameBytes.length);
    put16(cd, 30, 0);
    put16(cd, 32, 0);
    put16(cd, 34, 0);
    put16(cd, 36, 0);
    put32(cd, 38, 0); // external attrs
    put32(cd, 42, offset); // local header offset
    cd.set(nameBytes, 46);
    central.push(cd);

    offset += local.length + entry.data.length;
  }

  const centralStart = offset;
  let centralSize = 0;
  for (const c of central) centralSize += c.length;

  const eocd = new Uint8Array(22);
  put32(eocd, 0, 0x06054b50);
  put16(eocd, 4, 0);
  put16(eocd, 6, 0);
  put16(eocd, 8, entries.length);
  put16(eocd, 10, entries.length);
  put32(eocd, 12, centralSize);
  put32(eocd, 16, centralStart);
  put16(eocd, 20, 0);

  const all = [...chunks, ...central, eocd];
  const total = all.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const part of all) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

/* ----------------------------- XML helpers ----------------------------- */
const escXml = (v: string): string =>
  v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // buang karakter kontrol yang ilegal di XML
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

/** index 0 -> "A", 25 -> "Z", 26 -> "AA" */
function colName(index: number): string {
  let n = index;
  let name = '';
  do {
    name = String.fromCharCode(65 + (n % 26)) + name;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return name;
}

const STYLE_HEADER = 1;

function buildSheetXml<T>(rows: T[], columns: ExcelColumn<T>[]): {
  xml: string;
  colWidths: number[];
} {
  const cell = (ref: string, text: string, style?: number): string => {
    const s = style ? ` s="${style}"` : '';
    return `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${escXml(text)}</t></is></c>`;
  };

  const lines: string[] = [];
  lines.push(
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
  );

  const lastCol = colName(Math.max(columns.length - 1, 0));
  const lastRow = rows.length + 1;
  lines.push(`<dimension ref="A1:${lastCol}${lastRow}"/>`);
  lines.push(
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
  );
  lines.push('<sheetFormatPr defaultRowHeight="15"/>');

  // Lebar kolom otomatis
  const colWidths = columns.map((c) => {
    let max = String(c.header).length;
    for (const row of rows) {
      const raw = c.value(row);
      const len = raw === null || raw === undefined ? 0 : String(raw).length;
      if (len > max) max = len;
    }
    return Math.min(Math.max(max + 2, 10), 55);
  });
  lines.push(
    '<cols>' +
      colWidths
        .map(
          (w, i) =>
            `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`
        )
        .join('') +
      '</cols>'
  );

  lines.push('<sheetData>');

  // Baris header
  lines.push('<row r="1" ht="22" customHeight="1">');
  columns.forEach((c, ci) => {
    lines.push(cell(`${colName(ci)}1`, String(c.header), STYLE_HEADER));
  });
  lines.push('</row>');

  // Baris data
  rows.forEach((row, ri) => {
    const r = ri + 2;
    lines.push(`<row r="${r}">`);
    columns.forEach((c, ci) => {
      const raw = c.value(row);
      const text = raw === null || raw === undefined ? '' : String(raw);
      lines.push(cell(`${colName(ci)}${r}`, text));
    });
    lines.push('</row>');
  });

  lines.push('</sheetData>');

  // Auto-filter di baris header
  if (columns.length > 0) {
    lines.push(
      `<autoFilter ref="A1:${lastCol}${Math.max(rows.length + 1, 1)}"/>`
    );
  }

  lines.push(
    '<pageMargins left="0.5" right="0.5" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>'
  );
  lines.push('</worksheet>');

  return { xml: lines.join(''), colWidths };
}

const STYLES_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2">' +
  '<font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
  '</fonts>' +
  '<fills count="3">' +
  '<fill><patternFill patternType="none"/></fill>' +
  '<fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFA6000E"/><bgColor indexed="64"/></patternFill></fill>' +
  '</fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="2">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';

export interface ExportExcelOptions<T> {
  /** Nama file tanpa ekstensi, mis. "Data-KIP-PIP-2027-01-01" */
  fileName: string;
  /** Nama sheet (maks. 31 karakter, tanpa : \ / ? * [ ]) */
  sheetName: string;
  columns: ExcelColumn<T>[];
  rows: T[];
}

/** Membangun buffer .xlsx (Uint8Array) dari data tabel. */
export function buildXlsx<T>({
  sheetName,
  columns,
  rows,
}: Omit<ExportExcelOptions<T>, 'fileName'>): Uint8Array {
  const { xml: sheetXml } = buildSheetXml(rows, columns);
  const safeSheet = (sheetName || 'Data').replace(/[:\\/?*[\]]/g, '').slice(0, 31) || 'Data';

  const files: ZipEntry[] = [
    {
      name: '[Content_Types].xml',
      data: ENC.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
          '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
          '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
          '</Types>'
      ),
    },
    {
      name: '_rels/.rels',
      data: ENC.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
          '</Relationships>'
      ),
    },
    {
      name: 'xl/workbook.xml',
      data: ENC.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
          'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          `<sheets><sheet name="${escXml(safeSheet)}" sheetId="1" r:id="rId1"/></sheets>` +
          '</workbook>'
      ),
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      data: ENC.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
          '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
          '</Relationships>'
      ),
    },
    { name: 'xl/styles.xml', data: ENC.encode(STYLES_XML) },
    { name: 'xl/worksheets/sheet1.xml', data: ENC.encode(sheetXml) },
  ];

  return buildZip(files);
}

/** Trigger unduhan file .xlsx di browser. */
export function exportToExcel<T>(options: ExportExcelOptions<T>): void {
  const { fileName, sheetName, columns, rows } = options;
  const bytes = buildXlsx({ sheetName, columns, rows });
  // salin ke ArrayBuffer "bersih" agar Blob tidak gagal karena SharedArrayBuffer/offset
  const buf = new Uint8Array(bytes.length);
  buf.set(bytes);
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Format tanggal ISO → "dd/mm/yyyy hh:mm" (zona waktu lokal) */
export function formatDateTimeId(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Format tanggal ISO → "dd/mm/yyyy" */
export function formatDateId(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Stempel waktu untuk nama file: "2027-01-01-1432" */
export function fileStamp(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}`;
}
