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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const prisma = new PrismaClient();

// Multer setup for image uploads
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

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

app.use(cors());
app.use(express.json());

// Serve uploaded images statically
app.use('/uploads', express.static(uploadsDir));

// Upload endpoint (cover & inline images)
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Tidak ada file yang diunggah' });
  }
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.json({ url: `${baseUrl}/uploads/${req.file.filename}` });
});

// Basic health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'PDIP Banjarnegara API is running' });
});

// Admin Auth Route
app.post('/api/auth/login', async (req, res) => {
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
      { id: user.id, username: user.username },
      process.env.JWT_SECRET || 'pdip_secret_key_123',
      { expiresIn: '1d' }
    );

    res.json({ token, username: user.username });
  } catch (error) {
    res.status(500).json({ error: 'Terjadi kesalahan pada server' });
  }
});

// Articles Routes (Public & Admin)
// ?search=keyword → cari di judul, konten, kategori, dan tagar (case-insensitive via SQLite LIKE)
app.get('/api/articles', async (req, res) => {
  const { search } = req.query;
  const keyword = typeof search === 'string' ? search.trim() : '';

  const articles = await prisma.article.findMany({
    where: {
      isPublished: true,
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
    if (!article) return res.status(404).json({ error: 'Article not found' });
    res.json(article);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch article' });
  }
});

app.post('/api/articles', async (req, res) => {
  const { title, content, category, imageUrl, tags } = req.body;
  const slug = title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
  
  try {
    const article = await prisma.article.create({
      data: { title, slug, content, category, imageUrl, tags: tags ?? null }
    });
    res.json(article);
  } catch (error) {
    res.status(400).json({ error: 'Failed to create article' });
  }
});

app.put('/api/articles/:id', async (req, res) => {
  const { id } = req.params;
  const { title, content, category, imageUrl, tags } = req.body;
  const slug = title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');

  try {
    const article = await prisma.article.update({
      where: { id: Number(id) },
      data: { title, slug, content, category, imageUrl, tags: tags ?? null }
    });
    res.json(article);
  } catch (error) {
    res.status(400).json({ error: 'Failed to update article' });
  }
});

app.delete('/api/articles/:id', async (req, res) => {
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

// Settings Routes
app.get('/api/settings', async (req, res) => {
  const settings = await prisma.setting.findMany();
  res.json(settings);
});

const PORT = process.env.PORT || 5000;
console.log('Starting server...');
// KIP PIP Registration Route
app.post('/api/kippip', async (req, res) => {
  try {
    const data = req.body;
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
      }
    });
    res.status(201).json(newReg);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to submit registration' });
  }
});

// KIP PIP Admin Routes
app.get('/api/kippip', async (req, res) => {
  try {
    const regs = await prisma.registrationKipPip.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(regs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch' });
  }
});

app.put('/api/kippip/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await prisma.registrationKipPip.update({
      where: { id: Number(req.params.id) },
      data: { status }
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update' });
  }
});

// Member Registration Routes
app.post('/api/members', async (req, res) => {
  try {
    const data = req.body;
    const newMember = await prisma.memberRegistration.create({
      data: {
        fullName: data.fullName,
        nik: data.nik,
        dob: data.dob,
        address: data.address,
        phone: data.phone,
        email: data.email,
        profession: data.profession,
      }
    });
    res.status(201).json(newMember);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to register member' });
  }
});

app.get('/api/members', async (req, res) => {
  try {
    const members = await prisma.memberRegistration.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(members);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

app.put('/api/members/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await prisma.memberRegistration.update({
      where: { id: Number(req.params.id) },
      data: { status }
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
app.post('/api/aspirations', async (req, res) => {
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

app.get('/api/aspirations', async (req, res) => {
  try {
    const asps = await prisma.aspiration.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(asps);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch aspirations' });
  }
});

app.put('/api/aspirations/:id', async (req, res) => {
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

// Structure Routes
app.get('/api/structures', async (req, res) => {
  try {
    const items = await prisma.structure.findMany({ orderBy: { order: 'asc' } });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch structures' });
  }
});

app.post('/api/structures', async (req, res) => {
  try {
    const { name, position, imageUrl, order } = req.body;
    const newItem = await prisma.structure.create({
      data: { name, position, imageUrl, order: order || 0 }
    });
    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create structure' });
  }
});

app.put('/api/structures/:id', async (req, res) => {
  try {
    const { name, position, imageUrl, order } = req.body;
    const updated = await prisma.structure.update({
      where: { id: Number(req.params.id) },
      data: { name, position, imageUrl, order }
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update structure' });
  }
});

app.delete('/api/structures/:id', async (req, res) => {
  try {
    await prisma.structure.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete structure' });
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

app.put('/api/settings', async (req, res) => {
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

// Dashboard Stats
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const articles = await prisma.article.count();
    const kipPip = await prisma.registrationKipPip.count();
    const members = await prisma.memberRegistration.count();
    const aspirations = await prisma.aspiration.count();

    const pendingKip = await prisma.registrationKipPip.count({ where: { status: 'PENDING' } });
    const unreadAspirations = await prisma.aspiration.count({ where: { status: 'UNREAD' } });

    res.json({
      articles,
      kipPip,
      members,
      aspirations,
      pendingKip,
      unreadAspirations
    });
  } catch (error) {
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

app.post('/api/multimedia', async (req, res) => {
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

app.put('/api/multimedia/:id', async (req, res) => {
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

app.delete('/api/multimedia/:id', async (req, res) => {
  try {
    await prisma.socialMediaEmbed.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete multimedia' });
  }
});

// Multer error handler (file too large, wrong type, etc.)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Ukuran file maksimal 5 MB' });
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
app.use(express.static(frontendPath));

app.use((req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
console.log('Finished index.ts initialization');
