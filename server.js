require('dotenv').config();
const express = require('express');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const db = new Database(process.env.DB_PATH || path.join(__dirname, 'data.db'));
db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE, password TEXT, role TEXT DEFAULT 'user', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS tests(id INTEGER PRIMARY KEY, section TEXT, title TEXT, content TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY, user_id INTEGER UNIQUE, rating INTEGER, text TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY, user_id INTEGER, test_id INTEGER, section TEXT, score INTEGER, level TEXT, detail TEXT, mock_id TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);

if (!db.prepare('SELECT COUNT(*) c FROM tests').get().c) {
  const ins = db.prepare('INSERT INTO tests(section,title,content) VALUES(?,?,?)');
  require('./seed').forEach(t => ins.run(t.section, t.title, JSON.stringify(t.content)));
}
const adminEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
if (!db.prepare('SELECT id FROM users WHERE email=?').get(adminEmail)) {
  db.prepare('INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)')
    .run('Admin', adminEmail, bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'Admin12345', 10), 'admin');
}

// Multilevel: har bo'lim 0-75 ball
const levelOf = s => (s >= 65 ? 'C1' : s >= 51 ? 'B2' : s >= 38 ? 'B1' : 'B1 dan past');
const SECTIONS = ['listening', 'reading', 'writing', 'speaking'];

const app = express();
app.get('/health', (req, res) => res.send('ok'));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const auth = (req, res, next) => {
  try {
    const p = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
    req.user = db.prepare('SELECT id,name,email,role FROM users WHERE id=?').get(p.id);
    if (!req.user) throw 0;
    next();
  } catch { res.status(401).json({ error: 'Qaytadan kiring' }); }
};
const admin = (req, res, next) => req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Ruxsat yo\'q' });
const token = u => jwt.sign({ id: u.id }, SECRET, { expiresIn: '30d' });
const wrap = fn => (req, res) => Promise.resolve(fn(req, res)).catch(e => res.status(500).json({ error: e.message }));

// ---------- Auth ----------
app.post('/api/register', wrap((req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6) return res.status(400).json({ error: 'Ism, email va kamida 6 belgili parol kiriting' });
  if (db.prepare('SELECT id FROM users WHERE email=?').get(email.toLowerCase())) return res.status(400).json({ error: 'Bu email band' });
  const r = db.prepare('INSERT INTO users(name,email,password) VALUES(?,?,?)').run(name.trim(), email.toLowerCase(), bcrypt.hashSync(password, 10));
  const user = { id: r.lastInsertRowid, name, email: email.toLowerCase(), role: 'user' };
  res.json({ token: token(user), user });
}));
app.post('/api/login', wrap((req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE email=?').get((req.body.email || '').toLowerCase());
  if (!u || !bcrypt.compareSync(req.body.password || '', u.password)) return res.status(400).json({ error: 'Email yoki parol noto\'g\'ri' });
  res.json({ token: token(u), user: { id: u.id, name: u.name, email: u.email, role: u.role } });
}));
app.get('/api/me', auth, (req, res) => res.json(req.user));

// ---------- Tests ----------
app.get('/api/tests', auth, (req, res) => {
  const q = req.query.section;
  const rows = q ? db.prepare('SELECT id,section,title FROM tests WHERE section=? ORDER BY id').all(q)
                 : db.prepare('SELECT id,section,title FROM tests ORDER BY id').all();
  res.json(rows);
});
app.get('/api/tests/:id', auth, (req, res) => {
  const t = db.prepare('SELECT * FROM tests WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Test topilmadi' });
  const content = JSON.parse(t.content);
  (content.parts || []).forEach(p => (p.questions || []).forEach(q => delete q.answer)); // javoblar yashiriladi
  res.json({ id: t.id, section: t.section, title: t.title, content });
});

const saveResult = (userId, test, score, detail, mockId) => {
  const level = levelOf(score);
  const r = db.prepare('INSERT INTO results(user_id,test_id,section,score,level,detail,mock_id) VALUES(?,?,?,?,?,?,?)')
    .run(userId, test.id, test.section, score, level, JSON.stringify(detail), mockId || null);
  return { id: r.lastInsertRowid, score, level, detail };
};

// Listening / Reading avtomatik tekshiruv
app.post('/api/submit', auth, (req, res) => {
  const { testId, answers, mockId } = req.body;
  const t = db.prepare('SELECT * FROM tests WHERE id=?').get(testId);
  if (!t || !['reading', 'listening'].includes(t.section)) return res.status(400).json({ error: 'Noto\'g\'ri test' });
  const content = JSON.parse(t.content);
  let total = 0, correct = 0; const key = [];
  content.parts.forEach((p, pi) => p.questions.forEach((q, qi) => {
    total++; key.push(q.answer);
    if (answers && answers[`${pi}_${qi}`] === q.answer) correct++;
  }));
  const score = Math.round((correct / total) * 75);
  res.json(saveResult(req.user.id, t, score, { correct, total, key, answers }, mockId));
});

// ---------- AI (Writing / Speaking) ----------
async function askAI(system, user) {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY kiritilmagan (.env yoki Render Environment)');
  const model = process.env.AI_MODEL || 'gemini-2.5-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 4000 }
    })
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || 'AI xatosi');
  const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('AI javobini o\'qib bo\'lmadi');
  return JSON.parse(m[0]);
}
const FORMAT = `Javobni FAQAT JSON ko'rinishida qaytaring: {"score": 0-75 oralig'ida butun son, "criteria": [{"name": "...", "score": 0-10, "comment": "..."}], "strengths": ["..."], "improvements": ["..."], "summary": "..."}. Izohlar (comment, strengths, improvements, summary) o'zbek tilida, lekin misollar va tuzatishlar inglizcha bo'lsin.`;

app.post('/api/ai/writing', auth, wrap(async (req, res) => {
  const { testId, tasks, mockId } = req.body;
  const t = db.prepare('SELECT * FROM tests WHERE id=? AND section=?').get(testId, 'writing');
  if (!t) return res.status(400).json({ error: 'Noto\'g\'ri test' });
  const content = JSON.parse(t.content);
  const body = content.tasks.map((k, i) => `TASK ${i + 1}: ${k.prompt}\n\nSTUDENT ANSWER:\n${(tasks[i] || '').slice(0, 5000) || '(bo\'sh)'}`).join('\n\n=====\n\n');
  const ai = await askAI(
    `Siz CEFR Multilevel (O'zbekiston) imtihonining tajribali Writing ekzaminatorisiz. Quyidagi mezonlar bo'yicha baholang: Task achievement, Coherence & cohesion, Lexical resource, Grammar range & accuracy. Umumiy ball 0-75 (B1: 38-50, B2: 51-64, C1: 65-75). Topshiriqdan chetga chiqish yoki juda qisqa javob uchun ballni kamaytiring. ${FORMAT}`, body);
  const score = Math.max(0, Math.min(75, Math.round(ai.score)));
  res.json(saveResult(req.user.id, t, score, { ai, tasks }, mockId));
}));

app.post('/api/ai/speaking', auth, wrap(async (req, res) => {
  const { testId, answers, mockId } = req.body;
  const t = db.prepare('SELECT * FROM tests WHERE id=? AND section=?').get(testId, 'speaking');
  if (!t) return res.status(400).json({ error: 'Noto\'g\'ri test' });
  const content = JSON.parse(t.content);
  const body = content.parts.map((k, i) => `QUESTION ${i + 1}: ${k.prompt}\n\nTRANSCRIPT OF STUDENT'S SPOKEN ANSWER:\n${(answers[i] || '').slice(0, 5000) || '(bo\'sh)'}`).join('\n\n=====\n\n');
  const ai = await askAI(
    `Siz CEFR Multilevel (O'zbekiston) imtihonining tajribali Speaking ekzaminatorisiz. Sizga talabaning nutqi transkripsiya ko'rinishida beriladi (talaffuzni to'liq baholab bo'lmaydi, shuni hisobga oling). Mezonlar: Fluency & coherence, Lexical resource, Grammar range & accuracy, Content/Task response. Umumiy ball 0-75 (B1: 38-50, B2: 51-64, C1: 65-75). Juda qisqa yoki mavzuga aloqasiz javoblarga past ball bering. ${FORMAT}`, body);
  const score = Math.max(0, Math.min(75, Math.round(ai.score)));
  res.json(saveResult(req.user.id, t, score, { ai, answers }, mockId));
}));

// ---------- Foydalanuvchi tarixi ----------
app.get('/api/history', auth, (req, res) => {
  res.json(db.prepare(`SELECT r.id,r.section,r.score,r.level,r.mock_id,r.created_at,t.title FROM results r LEFT JOIN tests t ON t.id=r.test_id WHERE r.user_id=? ORDER BY r.id DESC LIMIT 100`).all(req.user.id));
});
app.get('/api/results/:id', auth, (req, res) => {
  const r = db.prepare('SELECT * FROM results WHERE id=? AND (user_id=? OR ?)').get(req.params.id, req.user.id, req.user.role === 'admin' ? 1 : 0);
  if (!r) return res.status(404).json({ error: 'Topilmadi' });
  r.detail = JSON.parse(r.detail);
  res.json(r);
});

// ---------- Fikr-mulohazalar (hamma ko'radi) ----------
app.get('/api/reviews', (req, res) => {
  const list = db.prepare(`SELECT r.id,r.user_id,r.rating,r.text,r.created_at,u.name FROM reviews r JOIN users u ON u.id=r.user_id ORDER BY r.id DESC LIMIT 200`).all();
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; list.forEach(r => dist[r.rating]++);
  const avg = list.length ? Math.round(list.reduce((a, r) => a + r.rating, 0) / list.length * 10) / 10 : 0;
  res.json({ list, dist, avg, count: list.length });
});
app.post('/api/reviews', auth, (req, res) => {
  const rating = parseInt(req.body.rating), text = String(req.body.text || '').trim().slice(0, 1000);
  if (!(rating >= 1 && rating <= 5) || text.length < 3) return res.status(400).json({ error: 'Yulduzcha tanlang va kamida 3 belgi yozing' });
  db.prepare(`INSERT INTO reviews(user_id,rating,text) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET rating=excluded.rating,text=excluded.text,created_at=CURRENT_TIMESTAMP`).run(req.user.id, rating, text);
  res.json({ ok: true });
});
app.delete('/api/admin/reviews/:id', auth, admin, (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ---------- Admin ----------
app.get('/api/admin/stats', auth, admin, (req, res) => {
  const one = q => db.prepare(q).get();
  const all = q => db.prepare(q).all();
  res.json({
    users: one(`SELECT COUNT(*) c FROM users WHERE role='user'`).c,
    attempts: one('SELECT COUNT(*) c FROM results').c,
    tests: one('SELECT COUNT(*) c FROM tests').c,
    reviews: one('SELECT COUNT(*) c FROM reviews').c,
    avgRating: one('SELECT ROUND(AVG(rating),1) a FROM reviews').a || 0,
    activeToday: one(`SELECT COUNT(DISTINCT user_id) c FROM results WHERE date(created_at)=date('now')`).c,
    bySection: all('SELECT section, COUNT(*) attempts, ROUND(AVG(score),1) avg, MAX(score) best FROM results GROUP BY section'),
    levels: all('SELECT level, COUNT(*) c FROM results GROUP BY level'),
    daily: all(`SELECT date(created_at) d, COUNT(*) c FROM results WHERE created_at >= date('now','-13 days') GROUP BY d ORDER BY d`),
    signups: all(`SELECT date(created_at) d, COUNT(*) c FROM users WHERE created_at >= date('now','-13 days') GROUP BY d ORDER BY d`),
    topUsers: all(`SELECT u.name, u.email, COUNT(r.id) attempts, ROUND(AVG(r.score),1) avg FROM results r JOIN users u ON u.id=r.user_id GROUP BY u.id ORDER BY attempts DESC LIMIT 8`),
    hardest: all(`SELECT t.title, t.section, COUNT(*) attempts, ROUND(AVG(r.score),1) avg FROM results r JOIN tests t ON t.id=r.test_id GROUP BY t.id HAVING attempts>=1 ORDER BY avg ASC LIMIT 5`)
  });
});
app.get('/api/admin/users', auth, admin, (req, res) => {
  res.json(db.prepare(`SELECT u.id,u.name,u.email,u.role,u.created_at, COUNT(r.id) attempts, ROUND(AVG(r.score),1) avg, MAX(r.created_at) last_active FROM users u LEFT JOIN results r ON r.user_id=u.id GROUP BY u.id ORDER BY u.id DESC`).all());
});
app.get('/api/admin/results', auth, admin, (req, res) => {
  res.json(db.prepare(`SELECT r.id,r.section,r.score,r.level,r.created_at,u.name,u.email,t.title FROM results r LEFT JOIN users u ON u.id=r.user_id LEFT JOIN tests t ON t.id=r.test_id ORDER BY r.id DESC LIMIT 200`).all());
});
app.post('/api/admin/tests', auth, admin, (req, res) => {
  const { section, title, content } = req.body;
  if (!SECTIONS.includes(section) || !title || !content) return res.status(400).json({ error: 'Bo\'lim, nom va kontent kerak' });
  const r = db.prepare('INSERT INTO tests(section,title,content) VALUES(?,?,?)').run(section, title, JSON.stringify(content));
  res.json({ id: r.lastInsertRowid });
});
app.delete('/api/admin/tests/:id', auth, admin, (req, res) => {
  db.prepare('DELETE FROM tests WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});
app.delete('/api/admin/users/:id', auth, admin, (req, res) => {
  db.prepare(`DELETE FROM results WHERE user_id=?`).run(req.params.id);
  db.prepare(`DELETE FROM users WHERE id=? AND role='user'`).run(req.params.id);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server ishga tushdi: http://localhost:${PORT}`));
