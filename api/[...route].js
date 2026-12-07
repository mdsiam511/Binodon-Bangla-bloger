const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID, createHash } = require('node:crypto');

const prisma = globalThis.__prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalThis.__prisma = prisma;
const COOKIE = 'bb_session';
const secret = () => {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error('AUTH_SECRET must be at least 32 characters.');
  return value;
};
const send = (res, status, data) => res.status(status).json(data);
const safeUser = u => ({ id: u.id, username: u.username, email: u.email, role: u.role, xp: u.xp, level: Math.floor(u.xp / 50) + 1 });
const readBody = req => typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
const clean = value => typeof value === 'string' ? value.trim() : '';
const validUrl = value => !value || /^https:\/\//i.test(value);

function cookieOptions() {
  return `Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
}
function getCookie(req, name) {
  const raw = req.headers.cookie || '';
  const entry = raw.split(';').map(x => x.trim()).find(x => x.startsWith(name + '='));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : '';
}
async function currentUser(req) {
  const token = getCookie(req, COOKIE);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, secret(), { algorithms: ['HS256'] });
    return await prisma.user.findUnique({ where: { id: payload.sub } });
  } catch { return null; }
}
async function requireAdmin(req, res) {
  const user = await currentUser(req);
  if (!user || user.role !== 'ADMIN') { send(res, 401, { error: 'Admin access required.' }); return null; }
  return user;
}
async function signIn(res, user) {
  const token = jwt.sign({ role: user.role }, secret(), { subject: user.id, expiresIn: '7d', algorithm: 'HS256' });
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; ${cookieOptions()}`);
}
async function notifyTelegram(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chat) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: message })
    });
  } catch (e) { console.error('Telegram notification failed'); }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  try {
    const pathname = new URL(req.url, 'https://local.invalid').pathname.replace(/\/$/, '');
    const parts = pathname.split('/').filter(Boolean).slice(1); // remove api
    const route = parts.join('/');
    const method = req.method;

    if (route === 'status' && method === 'GET') {
      await prisma.$queryRaw`SELECT 1`;
      return send(res, 200, { ok: true, service: 'Binodon Bangladesh API' });
    }

    if (route === 'content' && method === 'GET') {
      const type = clean(new URL(req.url, 'https://local.invalid').searchParams.get('type')).toUpperCase();
      const where = { published: true, ...( ['GAME','NOVEL','ARTICLE'].includes(type) ? { type } : {}) };
      const items = await prisma.content.findMany({ where, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }], include: { chapters: { orderBy: { sortOrder: 'asc' }, select: { id: true, title: true, body: true, sortOrder: true } } } });
      return send(res, 200, { items });
    }

    if (route === 'auth/register' && method === 'POST') {
      const b = readBody(req), username = clean(b.username), email = clean(b.email).toLowerCase(), password = typeof b.password === 'string' ? b.password : '';
      if (!/^[\p{L}\p{N}_]{3,24}$/u.test(username) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 72) return send(res, 400, { error: 'Username (3–24), valid email, and password (10–72 characters) required.' });
      const hash = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({ data: { username, email, passwordHash: hash } });
      await signIn(res, user);
      await notifyTelegram(`New Binodon Bangladesh user: ${username} (${email})`);
      return send(res, 201, { user: safeUser(user) });
    }

    if (route === 'auth/login' && method === 'POST') {
      const b = readBody(req), email = clean(b.email).toLowerCase(), password = typeof b.password === 'string' ? b.password : '';
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) return send(res, 401, { error: 'Email or password is incorrect.' });
      await signIn(res, user);
      return send(res, 200, { user: safeUser(user) });
    }

    if (route === 'auth/me' && method === 'GET') {
      const user = await currentUser(req);
      return send(res, 200, { user: user ? safeUser(user) : null });
    }

    if (route === 'auth/logout' && method === 'POST') {
      res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      return send(res, 200, { ok: true });
    }

    if (route === 'xp/award' && method === 'POST') {
      const user = await currentUser(req);
      if (!user) return send(res, 401, { error: 'Please log in to earn XP.' });
      const b = readBody(req), action = clean(b.action), date = new Date().toISOString().slice(0, 10);
      let eventKey, points;
      if (action === 'share') { eventKey = `share:${date}`; points = 5; }
      else if (action === 'mini-game') { eventKey = `mini-game:${date}`; points = 5; }
      else if (action.startsWith('read:')) {
        const contentId = action.slice(5);
        const item = await prisma.content.findFirst({ where: { id: contentId, type: 'NOVEL', published: true } });
        if (!item) return send(res, 404, { error: 'Novel not found.' });
        eventKey = `read:${contentId}`; points = 10;
      } else return send(res, 400, { error: 'Unsupported XP action.' });
      try {
        const updated = await prisma.$transaction(async tx => {
          await tx.xPEvent.create({ data: { userId: user.id, eventKey, points } });
          return tx.user.update({ where: { id: user.id }, data: { xp: { increment: points } } });
        });
        return send(res, 200, { user: safeUser(updated), awarded: points });
      } catch (e) {
        if (e.code === 'P2002') return send(res, 200, { user: safeUser(user), awarded: 0, message: 'Already claimed.' });
        throw e;
      }
    }

    if (route === 'online/heartbeat' && method === 'POST') {
      const b = readBody(req);
      let id = clean(b.sessionId);
      if (!/^[0-9a-f-]{36}$/i.test(id)) return send(res, 400, { error: 'Valid sessionId required.' });
      // Store only a hash of the random browser session identifier; no IP address is stored.
      id = createHash('sha256').update(id).digest('hex');
      await prisma.onlineSession.upsert({ where: { id }, create: { id }, update: { lastSeenAt: new Date() } });
      const cutoff = new Date(Date.now() - 3 * 60 * 1000);
      await prisma.onlineSession.deleteMany({ where: { lastSeenAt: { lt: cutoff } } });
      const count = await prisma.onlineSession.count({ where: { lastSeenAt: { gte: cutoff } } });
      return send(res, 200, { online: count });
    }

    if (route === 'admin/bootstrap' && method === 'POST') {
      const b = readBody(req);
      if (!process.env.ADMIN_SETUP_SECRET || b.setupSecret !== process.env.ADMIN_SETUP_SECRET) return send(res, 403, { error: 'Invalid setup secret.' });
      if (await prisma.user.count({ where: { role: 'ADMIN' } })) return send(res, 409, { error: 'An admin account already exists. Bootstrap is closed.' });
      const username = clean(b.username), email = clean(b.email).toLowerCase(), password = typeof b.password === 'string' ? b.password : '';
      if (!/^[\p{L}\p{N}_]{3,24}$/u.test(username) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 72) return send(res, 400, { error: 'Valid username/email and a 12–72 character password required.' });
      const user = await prisma.user.create({ data: { username, email, passwordHash: await bcrypt.hash(password, 12), role: 'ADMIN' } });
      await signIn(res, user);
      return send(res, 201, { user: safeUser(user), message: 'Admin created. Remove ADMIN_SETUP_SECRET from your deployment environment now.' });
    }

    if (route.startsWith('admin/')) {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      if (route === 'admin/content' && method === 'GET') {
        const items = await prisma.content.findMany({ orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }], include: { chapters: { orderBy: { sortOrder: 'asc' } } } });
        return send(res, 200, { items });
      }
      if (route === 'admin/content' && method === 'POST') {
        const b = readBody(req), type = clean(b.type).toUpperCase(), title = clean(b.title);
        if (!['GAME','NOVEL','ARTICLE'].includes(type) || !title || title.length > 180 || !validUrl(b.image) || !validUrl(b.targetUrl)) return send(res, 400, { error: 'Valid type, title, and HTTPS image/target URLs required.' });
        const item = await prisma.content.create({ data: { type, title, description: clean(b.description), image: clean(b.image), badge: clean(b.badge), author: clean(b.author), genre: clean(b.genre), summary: clean(b.summary), body: clean(b.body), targetUrl: clean(b.targetUrl), published: b.published !== false, sortOrder: Number.isInteger(b.sortOrder) ? b.sortOrder : 0 } });
        await notifyTelegram(`New ${type} published on Binodon Bangladesh: ${title}`);
        return send(res, 201, { item });
      }
      if (parts[1] === 'content' && parts[2] && method === 'PATCH') {
        const id = parts[2], b = readBody(req), data = {};
        for (const key of ['title','description','image','badge','author','genre','summary','body','targetUrl']) if (typeof b[key] === 'string') data[key] = clean(b[key]);
        if (data.title && data.title.length > 180) return send(res, 400, { error: 'Title too long.' });
        if ((data.image && !validUrl(data.image)) || (data.targetUrl && !validUrl(data.targetUrl))) return send(res, 400, { error: 'URLs must use HTTPS.' });
        if (typeof b.published === 'boolean') data.published = b.published;
        if (Number.isInteger(b.sortOrder)) data.sortOrder = b.sortOrder;
        const item = await prisma.content.update({ where: { id }, data });
        return send(res, 200, { item });
      }
      if (parts[1] === 'content' && parts[2] && method === 'DELETE') {
        await prisma.content.delete({ where: { id: parts[2] } });
        return send(res, 200, { ok: true });
      }
      if (parts[1] === 'chapters' && method === 'POST') {
        const b = readBody(req), contentId = clean(b.contentId), title = clean(b.title), body = clean(b.body);
        const parent = await prisma.content.findFirst({ where: { id: contentId, type: 'NOVEL' } });
        if (!parent || !title || !body) return send(res, 400, { error: 'A valid novel, chapter title, and chapter text are required.' });
        const chapter = await prisma.chapter.create({ data: { contentId, title, body, sortOrder: Number.isInteger(b.sortOrder) ? b.sortOrder : 0 } });
        return send(res, 201, { chapter });
      }
      if (parts[1] === 'chapters' && parts[2] && method === 'DELETE') {
        await prisma.chapter.delete({ where: { id: parts[2] } });
        return send(res, 200, { ok: true });
      }
    }

    return send(res, 404, { error: 'Route not found.' });
  } catch (error) {
    if (error.code === 'P2002') return send(res, 409, { error: 'That username or email is already in use.' });
    if (error.code === 'P2025') return send(res, 404, { error: 'Record not found.' });
    console.error('API error:', error.message);
    return send(res, 500, { error: 'Server error. Check deployment logs for details.' });
  }
};
