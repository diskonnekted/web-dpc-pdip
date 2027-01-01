import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { rateLimit } from 'express-rate-limit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

// Secret JWT: WAJIB dari .env. Kalau tidak ada, dibuat acak per-proses (bukan string
// statis yang bisa ditebak publik) + peringatan, sehingga token lama jadi tidak valid
// alih-alih memakai kunci publik 'pdip_secret_key_123'.
const JWT_SECRET: string = process.env.JWT_SECRET || (() => {
  console.warn('[PERINGATAN] JWT_SECRET tidak diset di .env — memakai secret acak sementara. Token akan dipatahkan setiap restart.');
  return crypto.randomBytes(48).toString('hex');
})();

const app = express();
// percaya X-Forwarded-For dari nginx (1 hop) agar IP klien terbaca benar
app.set('trust proxy', 1);
const prisma = new PrismaClient();

// --- Rate limiting ---------------------------------------------------------
// Lindungi login dari brute-force dan endpoint upload/aspirasi publik dari spam.

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  limit: 10,                 // maks 10 percobaan login per IP per 15 menit
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' },
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 jam
  limit: 40,                 // maks 40 upload per IP per jam
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak unggahan. Coba lagi nanti.' },
});

const publicPostLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 jam
  limit: 20,                 // maks 20 kiriman publik per IP per jam (aspirasi, kippip, gabung)
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak kiriman. Coba lagi nanti.' },
});

// Multer setup for image uploads
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB (maks per file)

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Hanya file gambar (JPG, PNG, WebP, GIF) yang diizinkan'));
    }
  },
});

// CORS: hanya domain resmi + dev lokal
const ALLOWED_ORIGINS = [
  'https://pdip-banjarnegara.id',
  'https://www.pdip-banjarnegara.id',
  'http://localhost:3001',
  'http://localhost:5173',
];
app.use(cors({
  origin: (origin, cb) => {
    // request tanpa Origin (curl, server-ke-server, same-origin navigasi) → izinkan
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
}));
app.use(express.json());

// Middleware: proteksi endpoint admin (verifikasi JWT Bearer token)
const authenticateAdmin = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Akses ditolak. Token autentikasi tidak tersedia.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    // Hanya admin & pengurus boleh mengelola konten dasbor
    if (!decoded.role || !['admin', 'pengurus'].includes(decoded.role)) {
      return res.status(403).json({ error: 'Role akun tidak memiliki akses ke dasbor.' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token tidak valid atau sudah kedaluwarsa.' });
  }
};

// Middleware: batasi endpoint hanya untuk role tertentu
const requireRole = (...roles: string[]) => (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Akses ditolak. Token autentikasi tidak tersedia.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    if (!roles.includes(decoded.role)) {
      return res.status(403).json({ error: 'Hanya admin yang boleh mengakses fitur ini.' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token tidak valid atau sudah kedaluwarsa.' });
  }
};

// Serve uploaded images statically
app.use('/uploads', express.static(uploadsDir, {
  setHeaders: (res) => {
    // Nama file upload unik & tidak berubah → boleh cache lama
    res.setHeader('Cache-Control', 'public, max-age=2592000');
  },
}));

// Upload endpoint (cover & inline images)
app.post('/api/upload', authenticateAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Tidak ada file yang diunggah' });
  }
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  // di balik reverse proxy http bisa masuk sebagai http:// — paksa https untuk domain produksi
  const url = `${baseUrl}/uploads/${req.file.filename}`.replace(/^http:\/\/(www\.)?pdip-banjarnegara\.id/i, 'https://pdip-banjarnegara.id');
  res.json({ url });
});

// Upload publik untuk pendaftar KIP/PIP (tanpa auth — rate limited by size/tipe)
// separate storage: uploads/kippip, hanya gambar + dokumen (pdf)
const kippipUploadsDir = path.join(uploadsDir, 'kippip');
if (!fs.existsSync(kippipUploadsDir)) {
  fs.mkdirSync(kippipUploadsDir, { recursive: true });
}

const memberUploadsDir = path.join(uploadsDir, 'members');
if (!fs.existsSync(memberUploadsDir)) {
  fs.mkdirSync(memberUploadsDir, { recursive: true });
}

const UPLOAD_IMAGE_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const UPLOAD_DOC_MIME = [
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

// Factory multer untuk folder upload tertentu
const makeUploader = (dir: string, mimes: string[], typeErrorMsg: string) =>
  multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, dir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
      },
    }),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (_req, file, cb) => {
      if (mimes.includes(file.mimetype)) cb(null, true);
      else cb(new Error(typeErrorMsg));
    },
  });

const uploadKipPipImage = makeUploader(kippipUploadsDir, UPLOAD_IMAGE_MIME, 'Foto harus berupa gambar (JPG, PNG, atau WebP)');
const uploadKipPipDoc = makeUploader(kippipUploadsDir, UPLOAD_DOC_MIME, 'Dokumen harus berupa gambar atau PDF/DOC/DOCX');

const uploadMemberImage = makeUploader(memberUploadsDir, UPLOAD_IMAGE_MIME, 'Foto harus berupa gambar (JPG, PNG, atau WebP)');
const uploadMemberDoc = makeUploader(memberUploadsDir, UPLOAD_DOC_MIME, 'Dokumen harus berupa gambar atau PDF/DOC/DOCX');

const publicUploadUrl = (req: any, folder: string, filename: string) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/uploads/${folder}/${filename}`.replace(
    /^http:\/\/(www\.)?pdip-banjarnegara\.id/i,
    'https://pdip-banjarnegara.id'
  );
};

// Foto diri & foto KTP
app.post('/api/kippip/upload/self', uploadLimiter, uploadKipPipImage.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file yang diunggah' });
  res.json({ url: publicUploadUrl(req, 'kippip', req.file.filename) });
});

app.post('/api/kippip/upload/ktp', uploadLimiter, uploadKipPipImage.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file yang diunggah' });
  res.json({ url: publicUploadUrl(req, 'kippip', req.file.filename) });
});

// Dokumen pendukung (opsional) — bisa lebih dari satu file sekaligus
app.post('/api/kippip/upload/doc', uploadLimiter, uploadKipPipDoc.array('files', 5), (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) return res.status(400).json({ error: 'Tidak ada file yang diunggah' });
  res.json({
    files: files.map((f) => ({
      url: publicUploadUrl(req, 'kippip', f.filename),
      name: f.originalname,
    })),
  });
});

// Upload publik untuk pendaftaran anggota (halaman /gabung)
app.post('/api/members/upload/self', uploadLimiter, uploadMemberImage.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file yang diunggah' });
  res.json({ url: publicUploadUrl(req, 'members', req.file.filename) });
});

app.post('/api/members/upload/ktp', uploadLimiter, uploadMemberImage.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file yang diunggah' });
  res.json({ url: publicUploadUrl(req, 'members', req.file.filename) });
});

app.post('/api/members/upload/doc', uploadLimiter, uploadMemberDoc.array('files', 5), (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) return res.status(400).json({ error: 'Tidak ada file yang diunggah' });
  res.json({
    files: files.map((f) => ({
      url: publicUploadUrl(req, 'members', f.filename),
      name: f.originalname,
    })),
  });
});

// Basic health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'PDIP Banjarnegara API is running' });
});

// Admin Auth Route
app.post('/api/auth/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) {
      return res.status(401).json({ error: 'Username atau password salah' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Username atau password salah' });
    }

    // Generate JWT token (expires in 1d)
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, username: user.username, role: user.role, name: user.name, avatar: user.avatar });
  } catch (error) {
    res.status(500).json({ error: 'Terjadi kesalahan pada server' });
  }
});

// Profil akun sendiri (siapa pun yang sedang login di dasbor)
const getTokenPayload = (req: any): any => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
  } catch {
    return null;
  }
};

app.get('/api/auth/me', (req: any, res) => {
  const payload = getTokenPayload(req);
  if (!payload) {
    return res.status(401).json({ error: 'Token tidak valid atau sudah kedaluwarsa.' });
  }
  prisma.user
    .findUnique({
      where: { id: payload.id },
      select: { id: true, username: true, name: true, role: true, avatar: true, createdAt: true },
    })
    .then((user) => {
      if (!user) return res.status(404).json({ error: 'Akun tidak ditemukan' });
      res.json({
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        createdAt: user.createdAt,
      });
    })
    .catch(() => res.status(500).json({ error: 'Terjadi kesalahan pada server' }));
});

// Ubah profil sendiri (nama, avatar, dan password opsional)
app.put('/api/auth/me', async (req: any, res) => {
  const payload = getTokenPayload(req);
  if (!payload) {
    return res.status(401).json({ error: 'Token tidak valid atau sudah kedaluwarsa.' });
  }
  const { name, avatar, password } = req.body || {};
  try {
    const data: any = {};
    if (typeof name === 'string' && name.trim()) data.name = name.trim();
    if (typeof avatar === 'string') data.avatar = avatar;
    if (password) {
      if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ error: 'Password minimal 8 karakter' });
      }
      data.password = await bcrypt.hash(password, 10);
    }
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Tidak ada perubahan yang dikirim' });
    }
    const updated = await prisma.user.update({
      where: { id: payload.id },
      data,
      select: { id: true, username: true, name: true, role: true, avatar: true, createdAt: true },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Terjadi kesalahan pada server' });
  }
});

// ============ Manajemen User (khusus admin) ============
const VALID_ROLES = ['admin', 'pengurus', 'kader', 'genz'];

// Daftar semua user (tanpa hash password)
app.get('/api/users', requireRole('admin'), async (req: any, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, username: true, name: true, role: true, avatar: true, createdAt: true, updatedAt: true },
    orderBy: { id: 'asc' },
  });
  res.json(users);
});

// Tambah user baru
app.post('/api/users', requireRole('admin'), async (req, res) => {
  const { username, password, name, role, avatar } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Username, password, dan role wajib diisi' });
  }
  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({ error: `Role tidak valid. Pilihan: ${VALID_ROLES.join(', ')}` });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password minimal 8 karakter' });
  }
  try {
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { username: username.trim().toLowerCase(), password: hashed, name: name || '', role, avatar: avatar || null },
      select: { id: true, username: true, name: true, role: true, avatar: true, createdAt: true },
    });
    res.status(201).json(user);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Username sudah dipakai' });
    }
    res.status(500).json({ error: 'Gagal membuat user' });
  }
});

// Ubah data user (nama, role, username; password opsional)
app.put('/api/users/:id', requireRole('admin'), async (req: any, res) => {
  const id = parseInt(req.params.id);
  const { username, password, name, role, avatar } = req.body;
  const data: any = {};
  if (username !== undefined) data.username = username.trim().toLowerCase();
  if (name !== undefined) data.name = name;
  if (avatar !== undefined) data.avatar = avatar;
  if (role !== undefined) {
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ error: `Role tidak valid. Pilihan: ${VALID_ROLES.join(', ')}` });
    }
    // Lindungi admin terakhir dari penurunan role
    if (role !== 'admin') {
      const target = await prisma.user.findUnique({ where: { id } });
      if (target && target.role === 'admin') {
        const adminCount = await prisma.user.count({ where: { role: 'admin' } });
        if (adminCount <= 1) {
          return res.status(400).json({ error: 'Tidak bisa menurunkan role admin terakhir. Buat admin lain terlebih dahulu.' });
        }
      }
    }
    data.role = role;
  }
  if (password) {
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password minimal 8 karakter' });
    }
    data.password = await bcrypt.hash(password, 10);
  }
  try {
    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, username: true, name: true, role: true, avatar: true, updatedAt: true },
    });
    res.json(user);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Username sudah dipakai' });
    }
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    res.status(500).json({ error: 'Gagal memperbarui user' });
  }
});

// Hapus user (tidak boleh menghapus diri sendiri atau admin terakhir)
app.delete('/api/users/:id', requireRole('admin'), async (req: any, res) => {
  const id = parseInt(req.params.id);
  if (req.user.id === id) {
    return res.status(400).json({ error: 'Tidak bisa menghapus akun Anda sendiri' });
  }
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return res.status(404).json({ error: 'User tidak ditemukan' });
  }
  if (target.role === 'admin') {
    const adminCount = await prisma.user.count({ where: { role: 'admin' } });
    if (adminCount <= 1) {
      return res.status(400).json({ error: 'Tidak bisa menghapus admin terakhir' });
    }
  }
  await prisma.user.delete({ where: { id } });
  res.json({ message: 'User berhasil dihapus' });
});

// Category Routes (kategori berita)
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: 'Gagal mengambil kategori' });
  }
});

app.post('/api/categories', authenticateAdmin, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Nama kategori wajib diisi' });
    }
    const nameTrim = name.trim();
    const slug = nameTrim.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const existing = await prisma.category.findFirst({
      where: { OR: [{ name: nameTrim }, { slug }] },
    });
    if (existing) {
      return res.status(400).json({ error: 'Kategori sudah ada' });
    }
    const category = await prisma.category.create({ data: { name: nameTrim, slug } });
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ error: 'Gagal menambah kategori' });
  }
});

app.put('/api/categories/:id', authenticateAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Nama kategori wajib diisi' });
    }
    const nameTrim = name.trim();
    const slug = nameTrim.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const duplicate = await prisma.category.findFirst({
      where: { id: { not: id }, OR: [{ name: nameTrim }, { slug }] },
    });
    if (duplicate) {
      return res.status(400).json({ error: 'Kategori sudah ada' });
    }
    const category = await prisma.category.update({ where: { id }, data: { name: nameTrim, slug } });
    res.json(category);
  } catch (error) {
    res.status(500).json({ error: 'Gagal memperbarui kategori' });
  }
});

app.delete('/api/categories/:id', authenticateAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const cat = await prisma.category.findUnique({ where: { id } });
    if (!cat) return res.status(404).json({ error: 'Kategori tidak ditemukan' });
    const usedCount = await prisma.article.count({ where: { category: cat.name } });
    if (usedCount > 0) {
      return res.status(400).json({ error: `Kategori masih dipakai ${usedCount} berita. Pindahkan berita ke kategori lain dulu.` });
    }
    await prisma.category.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Gagal menghapus kategori' });
  }
});

// Articles Routes (Public & Admin)
// ?search=keyword → cari di judul, konten, kategori, dan tagar (case-insensitive via SQLite LIKE)
// ?category=Nama → filter berdasarkan kategori (abaikan kalau "Semua")
app.get('/api/articles', async (req, res) => {
  const { search, category } = req.query;
  const keyword = typeof search === 'string' ? search.trim() : '';
  const categoryFilter = typeof category === 'string' && category.trim() && category !== 'Semua' ? category.trim() : null;

  const articles = await prisma.article.findMany({
    where: {
      isPublished: true,
      ...(categoryFilter ? { category: categoryFilter } : {}),
      ...(keyword
        ? {
            OR: [
              { title: { contains: keyword } },
              { content: { contains: keyword } },
              { category: { contains: keyword } },
              { tags: { contains: keyword } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' }
  });
  res.json(articles);
});

app.get('/api/articles/:slug', async (req, res) => {
  try {
    const article = await prisma.article.findUnique({
      where: { slug: req.params.slug }
    });
    // Artikel draft (isPublished=false) tidak boleh tampil ke publik
    if (!article || !article.isPublished) return res.status(404).json({ error: 'Article not found' });
    // GET tidak lagi menaikkan views (bot/crawler/reload ikut terhitung & GET tak boleh
    // punya efek samping). Gunakan POST /api/articles/:slug/view dari halaman detail.
    res.json(article);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch article' });
  }
});

// Counter pembaca (dipanggil sekali per kunjungan dari halaman detail artikel)
app.post('/api/articles/:slug/view', publicPostLimiter, async (req, res) => {
  try {
    const updated = await prisma.article.update({
      where: { slug: req.params.slug },
      data: { views: { increment: 1 } },
      select: { views: true },
    });
    res.json(updated);
  } catch (error) {
    res.status(404).json({ error: 'Article not found' });
  }
});

app.post('/api/articles', authenticateAdmin, async (req, res) => {
  const { title, content, category, imageUrl, tags, isPublished } = req.body;
  const slug = title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
  
  try {
    const article = await prisma.article.create({
      data: { title, slug, content, category, imageUrl, tags: tags ?? null, isPublished: isPublished !== false }
    });
    res.json(article);
  } catch (error) {
    res.status(400).json({ error: 'Failed to create article' });
  }
});

app.put('/api/articles/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  const { title, content, category, imageUrl, tags, isPublished } = req.body;
  const slug = title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');

  try {
    const article = await prisma.article.update({
      where: { id: Number(id) },
      data: { title, slug, content, category, imageUrl, tags: tags ?? null, ...(isPublished !== undefined ? { isPublished: !!isPublished } : {}) }
    });
    res.json(article);
  } catch (error) {
    res.status(400).json({ error: 'Failed to update article' });
  }
});

app.delete('/api/articles/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.article.delete({ where: { id: Number(id) } });
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: 'Failed to delete article' });
  }
});

// Structure Routes
app.get('/api/structures', async (req, res) => {
  const structures = await prisma.structure.findMany({
    orderBy: { order: 'asc' }
  });
  res.json(structures);
});

const PORT = process.env.PORT || 5000;
console.log('Starting server...');
// KIP PIP Registration Route
app.post('/api/kippip', publicPostLimiter, async (req, res) => {
  try {
    const data = req.body;

    if (!data.selfPhotoUrl || !data.ktpPhotoUrl) {
      return res.status(400).json({
        error: 'Foto diri dan foto KTP wajib diunggah sebelum mengirim formulir.',
      });
    }

    const docs = Array.isArray(data.supportingDocs) ? data.supportingDocs : [];

    const newReg = await prisma.registrationKipPip.create({
      data: {
        fullName: data.fullName,
        nik: data.nik,
        nisn: data.nisn,
        schoolName: data.schoolName,
        programType: data.programType,
        parentName: data.parentName,
        address: data.address,
        phoneNumber: data.phoneNumber,
        selfPhotoUrl: data.selfPhotoUrl,
        ktpPhotoUrl: data.ktpPhotoUrl,
        supportingDocs: docs.length > 0 ? JSON.stringify(docs) : null,
      }
    });
    res.status(201).json(newReg);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to submit registration' });
  }
});

// KIP PIP Admin Routes
app.get('/api/kippip', authenticateAdmin, async (req, res) => {
  try {
    const regs = await prisma.registrationKipPip.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(regs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch' });
  }
});

app.put('/api/kippip/:id', authenticateAdmin, async (req, res) => {
  try {
    const { status, selfPhotoUrl, ktpPhotoUrl, supportingDocs } = req.body;
    const data: any = {};
    if (status !== undefined) data.status = status;

    // Admin boleh melengkapi foto/dokumen untuk pendaftaran lama (data lama
    // yang dibuat sebelum fitur upload tersedia).
    if (selfPhotoUrl !== undefined) data.selfPhotoUrl = selfPhotoUrl;
    if (ktpPhotoUrl !== undefined) data.ktpPhotoUrl = ktpPhotoUrl;
    if (supportingDocs !== undefined) {
      const docs = Array.isArray(supportingDocs) ? supportingDocs : [];
      data.supportingDocs = docs.length > 0 ? JSON.stringify(docs) : null;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Tidak ada perubahan yang dikirim' });
    }

    const updated = await prisma.registrationKipPip.update({
      where: { id: Number(req.params.id) },
      data
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update' });
  }
});

// Member Registration Routes
app.post('/api/members', publicPostLimiter, async (req, res) => {
  try {
    const data = req.body;

    if (!data.selfPhotoUrl || !data.ktpPhotoUrl) {
      return res.status(400).json({
        error: 'Foto diri dan foto KTP wajib diunggah sebelum mengirim formulir.',
      });
    }

    const docs = Array.isArray(data.supportingDocs) ? data.supportingDocs : [];

    const newMember = await prisma.memberRegistration.create({
      data: {
        fullName: data.fullName,
        nik: data.nik,
        dob: data.dob,
        address: data.address,
        phone: data.phone,
        email: data.email,
        profession: data.profession,
        selfPhotoUrl: data.selfPhotoUrl,
        ktpPhotoUrl: data.ktpPhotoUrl,
        supportingDocs: docs.length > 0 ? JSON.stringify(docs) : null,
      }
    });
    res.status(201).json(newMember);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to register member' });
  }
});

app.get('/api/members', authenticateAdmin, async (req, res) => {
  try {
    const members = await prisma.memberRegistration.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(members);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

app.put('/api/members/:id', authenticateAdmin, async (req, res) => {
  try {
    const { status, selfPhotoUrl, ktpPhotoUrl, supportingDocs } = req.body;
    const data: any = {};
    if (status !== undefined) data.status = status;

    // Admin boleh melengkapi foto/dokumen untuk pendaftaran lama.
    if (selfPhotoUrl !== undefined) data.selfPhotoUrl = selfPhotoUrl;
    if (ktpPhotoUrl !== undefined) data.ktpPhotoUrl = ktpPhotoUrl;
    if (supportingDocs !== undefined) {
      const docs = Array.isArray(supportingDocs) ? supportingDocs : [];
      data.supportingDocs = docs.length > 0 ? JSON.stringify(docs) : null;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Tidak ada perubahan yang dikirim' });
    }

    const updated = await prisma.memberRegistration.update({
      where: { id: Number(req.params.id) },
      data
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update member' });
  }
});

app.get('/api/members/check/:nik', async (req, res) => {
  try {
    const { nik } = req.params;
    const member = await prisma.memberRegistration.findFirst({
      where: { nik }
    });
    if (!member) {
      return res.status(404).json({ error: 'Data KTA tidak ditemukan' });
    }
    res.json(member);
  } catch (error) {
    res.status(500).json({ error: 'Gagal memeriksa status keanggotaan' });
  }
});

// Aspiration Routes
app.post('/api/aspirations', publicPostLimiter, async (req, res) => {
  try {
    const data = req.body;
    const newAspiration = await prisma.aspiration.create({
      data: {
        senderName: data.senderName,
        phone: data.phone,
        category: data.category,
        content: data.content,
      }
    });
    res.status(201).json(newAspiration);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to submit aspiration' });
  }
});

app.get('/api/aspirations', authenticateAdmin, async (req, res) => {
  try {
    const asps = await prisma.aspiration.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(asps);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch aspirations' });
  }
});

app.put('/api/aspirations/:id', authenticateAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await prisma.aspiration.update({
      where: { id: Number(req.params.id) },
      data: { status }
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update aspiration' });
  }
});

app.post('/api/structures', authenticateAdmin, async (req, res) => {
  try {
    const { name, position, imageUrl, order, quote, termLabel, isCore } = req.body;
    const newItem = await prisma.structure.create({
      data: { name, position, imageUrl, order: order || 0, quote, termLabel, isCore: !!isCore }
    });
    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create structure' });
  }
});

app.put('/api/structures/:id', authenticateAdmin, async (req, res) => {
  try {
    const { name, position, imageUrl, order, quote, termLabel, isCore } = req.body;
    const updated = await prisma.structure.update({
      where: { id: Number(req.params.id) },
      data: { name, position, imageUrl, order, quote, termLabel, isCore: !!isCore }
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update structure' });
  }
});

app.delete('/api/structures/:id', authenticateAdmin, async (req, res) => {
  try {
    await prisma.structure.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete structure' });
  }
});

// Fraksi Member Routes (Fraksi PDI Perjuangan DPRD)
app.get('/api/fraksi', async (req, res) => {
  try {
    const members = await prisma.fraksiMember.findMany({
      orderBy: { order: 'asc' }
    });
    res.json(members);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch fraksi members' });
  }
});

app.post('/api/fraksi', authenticateAdmin, async (req, res) => {
  try {
    const { name, position, imageUrl, order, quote, termLabel, isFeatured } = req.body;
    const newItem = await prisma.fraksiMember.create({
      data: {
        name,
        position,
        imageUrl,
        order: order || 0,
        quote,
        termLabel,
        isFeatured: !!isFeatured
      }
    });
    res.status(201).json(newItem);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create fraksi member' });
  }
});

app.put('/api/fraksi/:id', authenticateAdmin, async (req, res) => {
  try {
    const { name, position, imageUrl, order, quote, termLabel, isFeatured } = req.body;
    const updated = await prisma.fraksiMember.update({
      where: { id: Number(req.params.id) },
      data: {
        name,
        position,
        imageUrl,
        order,
        quote,
        termLabel,
        isFeatured: !!isFeatured
      }
    });
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update fraksi member' });
  }
});

app.delete('/api/fraksi/:id', authenticateAdmin, async (req, res) => {
  try {
    await prisma.fraksiMember.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete fraksi member' });
  }
});

// Settings Routes
app.get('/api/settings', async (req, res) => {
  try {
    const items = await prisma.setting.findMany();
    const settingsMap = items.reduce((acc: any, curr) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    res.json(settingsMap);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

app.put('/api/settings', authenticateAdmin, async (req, res) => {
  try {
    const settings = req.body; // e.g. { visi: '...', misi: '...' }
    for (const [key, value] of Object.entries(settings)) {
      await prisma.setting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) }
      });
    }
    res.json({ message: 'Settings updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Tracking kunjungan halaman publik
app.post('/api/track', async (req, res) => {
  try {
    const path = String(req.body?.path || '').slice(0, 200);
    const referrer = String(req.body?.referrer || '').slice(0, 300);
    if (!path || !path.startsWith('/')) return res.status(400).json({ error: 'Invalid path' });
    await prisma.pageView.create({ data: { path, referrer: referrer || null } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Track failed' });
  }
});

// Dashboard Stats (data lengkap untuk dasbor informatif)
app.get('/api/dashboard/stats', authenticateAdmin, async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const monthAgo = new Date(Date.now() - 30 * 86400000);
    const days14 = new Date(Date.now() - 13 * 86400000);
    days14.setHours(0, 0, 0, 0);

    const [
      articles, publishedArticles, kipPip, members, aspirations,
      pendingKip, pendingMembers, unreadAspirations,
      userRows, structures, coreStructures, categories,
      latestArticles, latestMembers, latestAspirations, articleGroups, totalViewsAgg,
      pageViewTotal, pageViewToday, pageViewWeek, pageViewMonth,
      recentViewRows, pageGroups, referrerGroups, topArticlesRows
    ] = await Promise.all([
      prisma.article.count(),
      prisma.article.count({ where: { isPublished: true } }),
      prisma.registrationKipPip.count(),
      prisma.memberRegistration.count(),
      prisma.aspiration.count(),
      prisma.registrationKipPip.count({ where: { status: 'PENDING' } }),
      prisma.memberRegistration.count({ where: { status: 'PENDING' } }),
      prisma.aspiration.count({ where: { status: 'UNREAD' } }),
      prisma.user.findMany({ select: { role: true } }),
      prisma.structure.count(),
      prisma.structure.count({ where: { isCore: true } }),
      prisma.category.count(),
      prisma.article.findMany({
        orderBy: { createdAt: 'desc' }, take: 5,
        select: { id: true, title: true, category: true, isPublished: true, createdAt: true },
      }),
      prisma.memberRegistration.findMany({
        orderBy: { createdAt: 'desc' }, take: 5,
        select: { id: true, fullName: true, profession: true, status: true, createdAt: true },
      }),
      prisma.aspiration.findMany({
        orderBy: { createdAt: 'desc' }, take: 5,
        select: { id: true, senderName: true, category: true, status: true, createdAt: true },
      }),
      prisma.article.groupBy({ by: ['category'], _count: { _all: true } }),
      prisma.article.aggregate({ _sum: { views: true } }),
      prisma.pageView.count(),
      prisma.pageView.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.pageView.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.pageView.count({ where: { createdAt: { gte: monthAgo } } }),
      prisma.pageView.findMany({
        where: { createdAt: { gte: days14 } },
        select: { createdAt: true },
      }),
      prisma.pageView.groupBy({
        by: ['path'], _count: { _all: true },
        orderBy: { _count: { path: 'desc' } }, take: 8,
      }),
      prisma.pageView.groupBy({
        by: ['referrer'], _count: { _all: true },
        orderBy: { _count: { referrer: 'desc' } }, take: 6,
      }),
      prisma.article.findMany({
        where: { isPublished: true, views: { gt: 0 } },
        orderBy: { views: 'desc' }, take: 5,
        select: { id: true, title: true, slug: true, views: true },
      }),
    ]);

    const byRole: Record<string, number> = { admin: 0, pengurus: 0, kader: 0, genz: 0 };
    userRows.forEach((u: { role: string }) => {
      byRole[u.role] = (byRole[u.role] || 0) + 1;
    });

    // Kunjungan per hari (14 hari terakhir) — di-bucket di JS agar konsisten dengan zona waktu server
    const dayKey = (d: Date) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD
    const buckets: Record<string, number> = {};
    for (let i = 13; i >= 0; i--) {
      buckets[dayKey(new Date(Date.now() - i * 86400000))] = 0;
    }
    (recentViewRows as { createdAt: Date }[]).forEach((r) => {
      const k = dayKey(new Date(r.createdAt));
      if (k in buckets) buckets[k]++;
    });
    const visitsByDay = Object.entries(buckets).map(([day, count]) => ({ day, count }));

    res.json({
      articles, publishedArticles, kipPip, members, aspirations,
      pendingKip, pendingMembers, unreadAspirations,
      users: userRows.length, byRole,
      structures, coreStructures, categories,
      latestArticles, latestMembers, latestAspirations,
      articlesByCategory: articleGroups.map((g: { category: string; _count: { _all: number } }) => ({
        category: g.category, count: g._count._all,
      })),
      totalViews: totalViewsAgg._sum.views || 0,
      visits: { total: pageViewTotal, today: pageViewToday, week: pageViewWeek, month: pageViewMonth },
      visitsByDay,
      topPages: pageGroups.map((g: { path: string; _count: { _all: number } }) => ({
        path: g.path, count: g._count._all,
      })),
      topReferrers: referrerGroups.map((g: { referrer: string | null; _count: { _all: number } }) => ({
        referrer: g.referrer || 'Langsung (Direct)', count: g._count._all,
      })),
      topArticles: topArticlesRows,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Multimedia Routes
app.get('/api/multimedia', async (req, res) => {
  try {
    const items = await prisma.socialMediaEmbed.findMany({ orderBy: { order: 'asc' } });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch multimedia' });
  }
});

app.post('/api/multimedia', authenticateAdmin, async (req, res) => {
  try {
    const { platform, title, embedCode, order, isActive } = req.body;
    const newItem = await prisma.socialMediaEmbed.create({
      data: { platform, title, embedCode, order: order || 0, isActive: isActive ?? true }
    });
    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create multimedia' });
  }
});

app.put('/api/multimedia/:id', authenticateAdmin, async (req, res) => {
  try {
    const { platform, title, embedCode, order, isActive } = req.body;
    const updated = await prisma.socialMediaEmbed.update({
      where: { id: Number(req.params.id) },
      data: { platform, title, embedCode, order, isActive }
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update multimedia' });
  }
});

app.delete('/api/multimedia/:id', authenticateAdmin, async (req, res) => {
  try {
    await prisma.socialMediaEmbed.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete multimedia' });
  }
});

// ===== BERITA NASIONAL DPP (scrape pdiperjuangan.id, cache 15 menit) =====
// Catatan: situs DPP memblokir fetch node (WAF filter fingerprint TLS/HTTP),
// tetapi curl CLI lolos — jadi pengambilan halaman dilakukan via curl.
let nasionalCache: { data: unknown; at: number } | null = null;
const NASIONAL_TTL = 15 * 60 * 1000;

const fetchNasionalHtml = (): Promise<string> =>
  new Promise((resolve, reject) => {
    execFile(
      'curl',
      [
        '-s', '-m', '25', '-L',
        '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        'https://pdiperjuangan.id/berita-nasional',
      ],
      { maxBuffer: 3 * 1024 * 1024 },
      (err, stdout) => (err ? reject(err) : resolve(String(stdout)))
    );
  });

app.get('/api/nasional', async (req, res) => {
  if (nasionalCache && Date.now() - nasionalCache.at < NASIONAL_TTL) {
    return res.json(nasionalCache.data);
  }
  try {
    const html = await fetchNasionalHtml();
    const items: { slug: string; title: string; image: string; author: string; date: string }[] = [];
    const re =
      /<a href="https:\/\/pdiperjuangan\.id\/artikel-detail\/([\w-]+)"[\s\S]{0,500}?<img src="([^"]+)"[\s\S]{0,500}?<p class="elipsis-2">\s*([\s\S]*?)<\/p>[\s\S]{0,500}?<span class="author">([^<]*)<\/span>\s*<span class="author-date">([\d-]*)<\/span>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) !== null && items.length < 8) {
      const title = m[3]
        .replace(/<[^>]*>/g, ' ')
        .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim();
      if (!title) continue;
      items.push({
        slug: m[1],
        title,
        image: m[2].replace(/^http:\/\//i, 'https://'),
        author: m[4].trim(),
        date: m[5].trim(),
      });
    }
    if (items.length === 0) throw new Error('parsing kosong — struktur situs berubah?');
    nasionalCache = { data: items, at: Date.now() };
    res.json(items);
  } catch (error) {
    // Bila upstream gagal tapi cache lama ada, pakai cache agar UI tidak kosong
    if (nasionalCache) return res.json(nasionalCache.data);
    res.status(502).json({ error: 'Gagal memuat berita nasional' });
  }
});

// ===== GALERI FOTO =====
app.get('/api/galleries', async (req, res) => {
  try {
    const galleries = await prisma.gallery.findMany({
      include: { photos: { orderBy: { order: 'asc' } } },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
    res.json(galleries);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch galleries' });
  }
});

app.get('/api/galleries/:id', async (req, res) => {
  try {
    const gallery = await prisma.gallery.findUnique({
      where: { id: Number(req.params.id) },
      include: { photos: { orderBy: { order: 'asc' } } },
    });
    if (!gallery) return res.status(404).json({ error: 'Gallery not found' });
    res.json(gallery);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch gallery' });
  }
});

app.post('/api/galleries', authenticateAdmin, async (req, res) => {
  try {
    const { title, cover, isActive = true, order = 0, photos = [] } = req.body;
    if (!title || !cover) return res.status(400).json({ error: 'Judul dan cover wajib diisi' });
    const gallery = await prisma.gallery.create({
      data: {
        title,
        cover,
        isActive: Boolean(isActive),
        order: Number(order) || 0,
        photos: {
          create: photos.map((p: { url: string; caption?: string }, i: number) => ({
            url: p.url,
            caption: p.caption || null,
            order: i,
          })),
        },
      },
      include: { photos: { orderBy: { order: 'asc' } } },
    });
    res.status(201).json(gallery);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create gallery' });
  }
});

app.put('/api/galleries/:id', authenticateAdmin, async (req, res) => {
  try {
    const { title, cover, isActive = true, order = 0, photos = [] } = req.body;
    if (!title || !cover) return res.status(400).json({ error: 'Judul dan cover wajib diisi' });
    const gallery = await prisma.gallery.update({
      where: { id: Number(req.params.id) },
      data: {
        title,
        cover,
        isActive: Boolean(isActive),
        order: Number(order) || 0,
        photos: {
          deleteMany: {},
          create: photos.map((p: { url: string; caption?: string }, i: number) => ({
            url: p.url,
            caption: p.caption || null,
            order: i,
          })),
        },
      },
      include: { photos: { orderBy: { order: 'asc' } } },
    });
    res.json(gallery);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update gallery' });
  }
});

app.delete('/api/galleries/:id', authenticateAdmin, async (req, res) => {
  try {
    await prisma.gallery.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete gallery' });
  }
});

// Multer error handler (file too large, wrong type, etc.)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Ukuran file maksimal 2 MB' });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

// Serve Frontend in Production
const frontendPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendPath, {
  setHeaders: (res, filePath) => {
    // Asset build Vite punya nama hash → boleh cache panjang
    if (filePath.includes(`${path.sep}assets${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  },
}));

// Asset build yang sudah tidak ada (hash lama) → 404, JANGAN fallback ke index.html.
// Kalau dijawab HTML, browser menolak file dengan error "MIME type text/html".
app.use('/assets', (req, res) => {
  res.status(404).end('Asset not found');
});

// Upload lama yang sudah terhapus → 404 juga, bukan HTML
app.use('/uploads', (req, res) => {
  res.status(404).end('File not found');
});

// Sitemap dinamis: halaman statis + semua artikel terbit (untuk Google Search Console)
const SITE_ORIGIN = 'https://pdip-banjarnegara.id';

app.get('/sitemap.xml', async (_req, res) => {
  try {
    const articles = await prisma.article.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });
    const latest = articles[0]?.updatedAt
      ? articles[0].updatedAt.toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    const staticUrls: [string, string, string][] = [
      [`${SITE_ORIGIN}/`, 'daily', '1.0'],
      [`${SITE_ORIGIN}/kabar`, 'daily', '0.9'],
      [`${SITE_ORIGIN}/profil`, 'monthly', '0.7'],
      [`${SITE_ORIGIN}/sikap-politik`, 'monthly', '0.7'],
      [`${SITE_ORIGIN}/lambang`, 'yearly', '0.5'],
      [`${SITE_ORIGIN}/multimedia`, 'weekly', '0.6'],
      [`${SITE_ORIGIN}/galeri`, 'weekly', '0.6'],
      [`${SITE_ORIGIN}/layanan-kip-pip`, 'monthly', '0.7'],
      [`${SITE_ORIGIN}/gabung`, 'monthly', '0.8'],
      [`${SITE_ORIGIN}/aspirasi`, 'monthly', '0.7'],
      [`${SITE_ORIGIN}/kontak`, 'monthly', '0.6'],
      [`${SITE_ORIGIN}/genz`, 'weekly', '0.6'],
      [`${SITE_ORIGIN}/genz/feed`, 'daily', '0.5'],
      [`${SITE_ORIGIN}/genz/care`, 'weekly', '0.5'],
      [`${SITE_ORIGIN}/genz/academy`, 'weekly', '0.5'],
      [`${SITE_ORIGIN}/kebijakan-privasi`, 'yearly', '0.3'],
      [`${SITE_ORIGIN}/syarat-ketentuan`, 'yearly', '0.3'],
    ];
    const urls = staticUrls.map(
      ([loc, freq, pri]) =>
        `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${latest}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${pri}</priority>\n  </url>`
    );
    for (const a of articles) {
      urls.push(
        `  <url>\n    <loc>${SITE_ORIGIN}/kabar/${a.slug}</loc>\n    <lastmod>${a.updatedAt
          .toISOString()
          .slice(0, 10)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
      );
    }
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=600');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  } catch (e) {
    console.error('sitemap error:', e);
    res.status(500).end();
  }
});

// SPA fallback untuk route halaman.
// Untuk halaman artikel (/kabar/:slug), meta Open Graph disuntikkan dari data
// artikel agar judul + cover berita muncul saat link dibagikan ke WhatsApp/medsos
// (scraper medsos tidak menjalankan JavaScript, jadi harus dari server).
const escapeAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Endpoint /api/* yang tidak terdaftar → 404 JSON, JANGAN fallback ke index.html
// (sebelumnya semua path tak dikenal dijawab HTML 200 → fetch JSON gagal parse).
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan' });
});

app.use(async (req, res) => {
  try {
    const match = /^\/kabar\/([a-z0-9-]+)\/?$/i.exec(req.path);
    if (req.method === 'GET' && match) {
      const article = await prisma.article.findFirst({
        where: { slug: match[1], isPublished: true },
        select: { title: true, content: true, imageUrl: true },
      });
      if (article) {
        const host = req.get('host') || 'pdip-banjarnegara.id';
        const proto =
          String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() ||
          (host.includes('pdip-banjarnegara.id') ? 'https' : req.protocol);
        const origin = `${proto}://${host}`;
        const plainRaw = (article.content || '')
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const plain =
          (plainRaw.length > 160
            ? plainRaw.slice(0, 160).replace(/\s+\S*$/, '') + '…'
            : plainRaw) || 'Berita DPC PDI Perjuangan Banjarnegara';
        let image = article.imageUrl || '/logopdip.png';
        if (image.startsWith('/')) image = origin + image;
        // Naikkan http → https untuk domain produksi (URL absolut lama tersimpan dari upload)
        image = image.replace(/^http:\/\/(www\.)?pdip-banjarnegara\.id/i, 'https://pdip-banjarnegara.id');
        const ogUrl = `${origin}/kabar/${match[1]}`;

        let html = await fs.promises.readFile(path.join(frontendPath, 'index.html'), 'utf8');
        const setMeta = (prop: string, val: string) => {
          const tag = `<meta property="${prop}" content="${escapeAttr(val)}" />`;
          const re = new RegExp(`<meta\\s+(?:property|name)="${prop}"[^>]*>`, 'i');
          html = re.test(html) ? html.replace(re, tag) : html.replace('</head>', `  ${tag}\n  </head>`);
        };
        setMeta('og:title', article.title);
        setMeta('og:description', plain);
        setMeta('og:image', image);
        setMeta('og:url', ogUrl);
        setMeta('og:type', 'article');
        setMeta('twitter:card', 'summary_large_image');
        setMeta('twitter:title', article.title);
        setMeta('twitter:description', plain);
        setMeta('twitter:image', image);
        return res.type('html').send(html);
      }
    }
    res.sendFile(path.join(frontendPath, 'index.html'));
  } catch (error) {
    res.sendFile(path.join(frontendPath, 'index.html'));
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
console.log('Finished index.ts initialization');
