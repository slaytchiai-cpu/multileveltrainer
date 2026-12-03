// ---------- Fon animatsiyasi: sichqoncha yaqinlashsa shakllar qochadi ----------
(function () {
  const cv = document.createElement('canvas'); cv.id = 'bg'; document.body.prepend(cv);
  const ctx = cv.getContext('2d'); let W, H, P = []; const m = { x: -999, y: -999 };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function init() {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    P = Array.from({ length: Math.min(110, Math.floor(W * H / 14000)) }, () => ({ x: rnd(0, W), y: rnd(0, H), bx: rnd(-.35, .35), by: rnd(-.35, .35), ex: 0, ey: 0, r: rnd(1.4, 3), rot: rnd(0, 6),
      k: Math.random() < .2 ? (Math.random() < .5 ? 'ring' : 'sq') : 'dot' }));
  }
  addEventListener('resize', init);
  addEventListener('pointermove', e => { m.x = e.clientX; m.y = e.clientY; });
  document.addEventListener('pointerleave', () => { m.x = m.y = -999; });
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const p of P) {
      const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
      if (d < 170 && d > 0) { const f = (170 - d) / 170 * 2.4; p.ex += dx / d * f; p.ey += dy / d * f; }
      p.ex *= .93; p.ey *= .93; p.rot += .01;
      if (!still) { p.x += p.bx + p.ex; p.y += p.by + p.ey; }
      if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
    }
    for (let i = 0; i < P.length; i++) {
      const a = P[i];
      for (let j = i + 1; j < P.length; j++) {
        const b = P[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 120) { ctx.strokeStyle = `rgba(92,140,255,${(1 - d / 120) * .35})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      ctx.strokeStyle = ctx.fillStyle = i % 3 ? 'rgba(80,140,255,.85)' : 'rgba(34,211,238,.85)'; ctx.lineWidth = 1.5;
      if (a.k === 'dot') { ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fill(); }
      else if (a.k === 'ring') { ctx.beginPath(); ctx.arc(a.x, a.y, a.r * 4, 0, 7); ctx.stroke(); }
      else { ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.rot); ctx.strokeRect(-a.r * 3, -a.r * 3, a.r * 6, a.r * 6); ctx.restore(); }
    }
    if (!still) requestAnimationFrame(frame);
  }
  init(); frame();
})();

const $ = s => document.querySelector(s);
const app = $('#app');
const S = { token: localStorage.getItem('token'), user: null };
let T = null, M = null; // T: joriy test, M: full mock holati
const SEC = {
  listening: ['Listening', 'Audio tinglang va savollarga javob bering'],
  reading: ['Reading', 'Matnlarni o\'qing, test savollariga javob bering'],
  writing: ['Writing', 'Xat va esse yozing — AI tekshiradi'],
  speaking: ['Speaking', 'Mikrofonga gapiring — AI baholaydi']
};
const ORDER = ['listening', 'reading', 'writing', 'speaking'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const levelOf = s => s >= 65 ? 'C1' : s >= 51 ? 'B2' : s >= 38 ? 'B1' : 'B1 dan past';

async function api(path, o = {}) {
  const r = await fetch('/api' + path, {
    method: o.method || (o.body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: 'Bearer ' + S.token } : {}) },
    body: o.body ? JSON.stringify(o.body) : undefined
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && S.token) { logout(); }
  if (!r.ok) throw new Error(j.error || 'Xatolik yuz berdi');
  return j;
}
const setErr = (m, el = '#err') => { const e = $(el); if (e) e.innerHTML = m ? `<div class="err">${esc(m)}</div>` : ''; };

function header() {
  const h = $('#top');
  h.innerHTML = `<span class="logo" onclick="home()">Multilevel Trainer</span>` + (S.user ? `<nav>
    <button onclick="home()">Bosh sahifa</button><button onclick="history_()">Natijalarim</button>
    <button onclick="reviews()">Fikrlar</button>
    ${S.user.role === 'admin' ? '<button onclick="adminView()">Admin panel</button>' : ''}
    <button onclick="logout()">Chiqish (${esc(S.user.name)})</button></nav>` : '');
}
function logout() { localStorage.removeItem('token'); S.token = null; S.user = null; M = null; auth('login'); }

// ---------- Auth ----------
function auth(mode = 'login') {
  header();
  const reg = mode === 'register';
  app.innerHTML = `<div class="auth"><div><p class="big">75<small>CEFR Multilevel imtihoniga tayyorlaning: Listening, Reading, Writing, Speaking va to'liq mock testlar.</small></p></div>
  <form class="card" onsubmit="return doAuth(event,'${mode}')">
    <h2>${reg ? 'Ro\'yxatdan o\'tish' : 'Kirish'}</h2><div id="err"></div>
    ${reg ? '<label for="n">Ism</label><input id="n" required>' : ''}
    <label for="e">Email</label><input id="e" type="email" required>
    <label for="p">Parol</label><input id="p" type="password" minlength="6" required>
    <div class="row" style="margin-top:18px"><button class="btn">${reg ? 'Hisob yaratish' : 'Kirish'}</button>
    <button type="button" class="btn alt" onclick="auth('${reg ? 'login' : 'register'}')">${reg ? 'Hisobim bor' : 'Yangi hisob'}</button></div>
  </form></div>`;
}
async function doAuth(ev, mode) {
  ev.preventDefault();
  try {
    const body = { email: $('#e').value, password: $('#p').value };
    if (mode === 'register') body.name = $('#n').value;
    const r = await api('/' + mode, { body });
    S.token = r.token; S.user = r.user; localStorage.setItem('token', r.token);
    home();
  } catch (e) { setErr(e.message); }
  return false;
}

// ---------- Home ----------
async function home() {
  header(); M = null; stopMedia();
  app.innerHTML = `<h1>Salom, ${esc(S.user.name)}</h1><p class="muted">Bo'limni tanlang yoki to'liq mock testni boshlang. Har bo'lim 75 balldan baholanadi.</p>
  <div class="card mock"><div><h3 style="margin:0 0 4px">To'liq Mock test</h3><span class="muted" style="color:#b9c5dc">Listening → Reading → Writing → Speaking, umumiy ball va daraja bilan</span></div>
  <button class="btn" onclick="startMock()">Mockni boshlash</button></div>
  <div class="grid g4">${ORDER.map(k => `<button class="sec ${k}" onclick="list('${k}')"><b>${SEC[k][0]}</b><span>${SEC[k][1]}</span></button>`).join('')}</div>
  <h2 style="margin-top:34px">So'nggi natijalar</h2><div id="recent" class="card muted">Yuklanmoqda…</div>`;
  const h = await api('/history');
  $('#recent').innerHTML = h.length ? histTable(h.slice(0, 5)) : 'Hali test topshirmagansiz. Yuqoridan bo\'limni tanlang.';
}
const histTable = h => `<div class="tablewrap"><table><tr><th>Bo'lim</th><th>Test</th><th>Ball</th><th>Daraja</th><th>Sana</th></tr>${h.map(r =>
  `<tr style="cursor:pointer" onclick="openResult(${r.id})"><td><span class="tag ${r.section}">${SEC[r.section][0]}</span></td><td>${esc(r.title || '—')}</td><td><b>${r.score}</b>/75</td><td>${esc(r.level)}</td><td>${esc(r.created_at.slice(0, 16))}</td></tr>`).join('')}</table></div>`;
async function history_() { header(); const h = await api('/history'); app.innerHTML = `<h1>Natijalarim</h1><div class="card">${h.length ? histTable(h) : 'Hali natija yo\'q.'}</div>`; }

async function list(section) {
  const ts = await api('/tests?section=' + section);
  app.innerHTML = `<button class="btn alt" onclick="home()">Orqaga</button><h1 style="margin-top:18px">${SEC[section][0]} testlari</h1>
  <div class="grid g2">${ts.map(t => `<div class="card"><h3>${esc(t.title)}</h3><button class="btn" onclick="openTest(${t.id})">Boshlash</button></div>`).join('') || '<div class="card">Bu bo\'limda hali test yo\'q.</div>'}</div>`;
}

// ---------- Mock ----------
async function startMock() {
  const queue = [];
  for (const s of ORDER) { const ts = await api('/tests?section=' + s); if (ts.length) queue.push(ts[Math.floor(Math.random() * ts.length)].id); }
  if (!queue.length) return alert('Testlar yo\'q');
  M = { id: 'm' + Date.now(), queue, i: 0, results: [] };
  openTest(queue[0]);
}

// ---------- Test runner ----------
function stopMedia() { try { speechSynthesis.cancel(); } catch {} if (rec) { rec.onend = null; try { rec.stop(); } catch {} rec = null; } clearInterval(tm); }
async function openTest(id) {
  stopMedia(); plays = {};
  T = await api('/tests/' + id);
  const c = T.content, sec = T.section;
  let body = '';
  if (sec === 'reading' || sec === 'listening') {
    body = c.parts.map((p, pi) => `<div class="card" style="margin-bottom:14px"><h3>${esc(p.title || 'Part ' + (pi + 1))}</h3>
      ${p.text ? `<div class="passage">${esc(p.text)}</div>` : ''}
      ${p.script || p.audioUrl ? `<div class="row"><button class="btn" onclick="playPart(${pi})">▶ Tinglash</button><span class="muted" id="pc${pi}">Ko'pi bilan 2 marta</span></div>` : ''}
      ${p.questions.map((q, qi) => `<div class="q"><p>${qi + 1}. ${esc(q.q)}</p>${q.options.map((o, oi) =>
        `<label class="opt"><input type="radio" name="a_${pi}_${qi}" value="${oi}"> ${esc(o)}</label>`).join('')}</div>`).join('')}</div>`).join('');
  } else if (sec === 'writing') {
    body = c.tasks.map((t, i) => `<div class="card" style="margin-bottom:14px"><h3>Task ${i + 1}</h3><p>${esc(t.prompt)}</p>
      <textarea id="w${i}" oninput="wc(${i},${t.minWords || 0})" placeholder="Javobingizni inglizcha yozing…"></textarea><p class="muted" id="wc${i}">0 so'z</p></div>`).join('');
  } else {
    body = `<p class="muted">Chrome brauzeri tavsiya etiladi. Mikrofonga ruxsat bering. Ovoz matnga aylantirilib AI ga yuboriladi; matnni tahrirlash ham mumkin.</p>` +
      c.parts.map((p, i) => `<div class="card" style="margin-bottom:14px"><h3>Part ${i + 1}</h3><p>${esc(p.prompt)}</p>
      <div class="row"><button class="btn red" id="rb${i}" onclick="toggleRec(${i})">Yozishni boshlash</button><span class="rec" id="dot${i}"></span><span class="muted" id="tm${i}">${p.seconds || 60} soniya</span></div>
      <textarea id="sp${i}" style="margin-top:12px;min-height:130px" placeholder="Gapirgan matningiz shu yerda paydo bo'ladi…"></textarea></div>`).join('');
  }
  app.innerHTML = `<div class="row sp"><h1 style="margin:0">${esc(T.title)}</h1>${M ? `<span class="tag ${sec}">Mock: ${M.i + 1}/${M.queue.length}</span>` : `<button class="btn alt" onclick="home()">Chiqish</button>`}</div>
  <div id="err"></div>${body}<button class="btn" id="sub" onclick="submitTest()">Yakunlash va tekshirish</button>`;
  window.scrollTo(0, 0);
}
let plays = {};
function playPart(i) {
  const p = T.content.parts[i]; plays[i] = (plays[i] || 0) + 1;
  if (plays[i] > 2) { $('#pc' + i).textContent = 'Limit tugadi'; return; }
  speechSynthesis.cancel();
  if (p.audioUrl) new Audio(p.audioUrl).play();
  else { const u = new SpeechSynthesisUtterance(p.script); u.lang = 'en-GB'; u.rate = .92; speechSynthesis.speak(u); }
  $('#pc' + i).textContent = `Qolgan urinish: ${2 - plays[i]}`;
}
function wc(i, min) { const n = ($('#w' + i).value.trim().match(/\S+/g) || []).length; $('#wc' + i).textContent = `${n} so'z` + (min ? ` (kamida ${min})` : ''); }

let rec = null, recIdx = -1, tm;
function toggleRec(i) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return alert('Brauzer ovoz tanishni qo\'llamaydi. Chrome ishlating yoki javobni qo\'lda yozing.');
  if (rec && recIdx === i) { rec.stop(); return; }
  if (rec) rec.stop();
  const r = new SR(); rec = r; recIdx = i;
  r.lang = 'en-US'; r.continuous = true; r.interimResults = true;
  const ta = $('#sp' + i), base = ta.value ? ta.value + ' ' : ''; let fin = '';
  r.onresult = e => { let it = ''; for (let k = e.resultIndex; k < e.results.length; k++) { const t = e.results[k][0].transcript; e.results[k].isFinal ? fin += t + ' ' : it += t; } ta.value = base + fin + it; };
  let left = T.content.parts[i].seconds || 60;
  clearInterval(tm); tm = setInterval(() => { left--; const el = $('#tm' + i); if (el) el.textContent = left + ' soniya'; if (left <= 0) r.stop(); }, 1000);
  r.onend = () => { clearInterval(tm); if (rec === r) { rec = null; recIdx = -1; } const d = $('#dot' + i), b = $('#rb' + i); if (d) d.classList.remove('live'); if (b) b.textContent = 'Yozishni boshlash'; };
  r.onerror = e => { if (e.error === 'not-allowed') alert('Mikrofonga ruxsat bering'); };
  r.start(); $('#dot' + i).classList.add('live'); $('#rb' + i).textContent = 'To\'xtatish';
}

async function submitTest() {
  stopMedia(); const btn = $('#sub'); btn.disabled = true; setErr('');
  try {
    const c = T.content; let res;
    if (T.section === 'reading' || T.section === 'listening') {
      const answers = {}; document.querySelectorAll('input[type=radio]:checked').forEach(r => { answers[r.name.slice(2)] = +r.value; });
      res = await api('/submit', { body: { testId: T.id, answers, mockId: M?.id } });
    } else if (T.section === 'writing') {
      btn.textContent = 'AI tekshirmoqda…';
      res = await api('/ai/writing', { body: { testId: T.id, tasks: c.tasks.map((_, i) => $('#w' + i).value), mockId: M?.id } });
    } else {
      btn.textContent = 'AI tekshirmoqda…';
      res = await api('/ai/speaking', { body: { testId: T.id, answers: c.parts.map((_, i) => $('#sp' + i).value), mockId: M?.id } });
    }
    if (M) M.results.push({ section: T.section, score: res.score });
    showResult(res, T);
  } catch (e) { setErr(e.message); btn.disabled = false; btn.textContent = 'Yakunlash va tekshirish'; }
}

// ---------- Natija ----------
function aiBlock(ai) {
  return `<div class="crit">${(ai.criteria || []).map(c => `<div><div class="row sp"><b>${esc(c.name)}</b><span>${esc(c.score)}/10</span></div><div class="bar"><i style="width:${Math.min(100, c.score * 10)}%"></i></div><div class="muted">${esc(c.comment)}</div></div>`).join('')}</div>
  <h3>Kuchli tomonlar</h3><ul class="fb">${(ai.strengths || []).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
  <h3>Yaxshilash kerak</h3><ul class="fb">${(ai.improvements || []).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
  <h3>Xulosa</h3><p>${esc(ai.summary)}</p>`;
}
function reviewBlock(test, d) {
  let n = 0;
  return test.content.parts.map((p, pi) => `<div class="card" style="margin-top:14px"><h3>${esc(p.title || 'Part ' + (pi + 1))}</h3>${p.questions.map((q, qi) => {
    const mine = d.answers?.[`${pi}_${qi}`], right = d.key[n++];
    return `<div class="q"><p>${esc(q.q)}</p>${q.options.map((o, oi) => `<div class="opt ${oi === right ? 'ok' : (oi === mine ? 'bad' : '')}">${esc(o)}${oi === right ? ' ✓' : (oi === mine ? ' ✗ (sizning javobingiz)' : '')}</div>`).join('')}</div>`;
  }).join('')}</div>`).join('');
}
function showResult(res, test) {
  const d = res.detail, isAI = !!d.ai;
  let next = '';
  if (M) {
    if (M.i < M.queue.length - 1) next = `<button class="btn" onclick="nextMock()">Keyingi bo'lim</button>`;
    else {
      const avg = Math.round(M.results.reduce((a, r) => a + r.score, 0) / M.results.length);
      next = `<div class="card" style="margin:16px 0"><h2>Mock natijasi</h2><p class="score">${avg}<span class="muted" style="font-size:1rem">/75</span></p><p><b>Umumiy daraja: ${levelOf(avg)}</b></p>
      ${M.results.map(r => `<div class="row sp"><span class="tag ${r.section}">${SEC[r.section][0]}</span><b>${r.score}/75</b></div>`).join('')}</div><button class="btn" onclick="home()">Bosh sahifa</button>`;
    }
  } else next = `<div class="row"><button class="btn" onclick="home()">Bosh sahifa</button><button class="btn alt" onclick="list('${test.section}')">Boshqa test</button></div>`;
  app.innerHTML = `<span class="tag ${test.section}">${SEC[test.section][0]}</span><h1 style="margin-top:8px">${esc(test.title)}</h1>
  <div class="card"><p class="score">${res.score}<span class="muted" style="font-size:1rem">/75</span></p><p><b>Daraja: ${esc(res.level)}</b>${isAI ? '' : ` &nbsp;·&nbsp; To'g'ri javoblar: ${d.correct}/${d.total}`}</p>${isAI ? aiBlock(d.ai) : ''}</div>
  ${!isAI ? reviewBlock(test, d) : ''}<div style="margin-top:18px">${next}</div>`;
  window.scrollTo(0, 0);
}
function nextMock() { M.i++; openTest(M.queue[M.i]); }
async function openResult(id) {
  const r = await api('/results/' + id); const t = await api('/tests/' + r.test_id).catch(() => null);
  if (!t) return alert('Test o\'chirilgan');
  M = null; showResult({ score: r.score, level: r.level, detail: r.detail }, t);
}

// ---------- Fikr-mulohazalar ----------
let RV = 0;
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
function pickStar(n) {
  RV = n; const el = $('#starpick');
  if (el) el.innerHTML = [1, 2, 3, 4, 5].map(i => `<button type="button" class="star ${i <= n ? 'on' : ''}" aria-label="${i} yulduz" onclick="pickStar(${i})">★</button>`).join('');
}
async function reviews() {
  header(); stopMedia(); M = null;
  const d = await api('/reviews'); const mine = d.list.find(r => r.user_id === S.user.id);
  app.innerHTML = `<h1>Fikr-mulohazalar</h1>
  <div class="grid g2"><div class="card"><p class="stat">${d.avg || '—'}</p><div class="stars">${stars(Math.round(d.avg))}</div><span class="muted">${d.count} ta baho</span>
    <div style="margin-top:12px">${[5, 4, 3, 2, 1].map(n => `<div class="row" style="gap:8px;flex-wrap:nowrap"><span style="width:14px">${n}</span><div class="bar" style="flex:1"><i style="width:${d.count ? d.dist[n] / d.count * 100 : 0}%"></i></div><span class="muted" style="width:30px">${d.dist[n]}</span></div>`).join('')}</div></div>
  <div class="card"><h3>${mine ? 'Fikringizni tahrirlang' : 'Fikringizni yozing'}</h3><div id="err"></div><div id="starpick" class="stars big"></div>
    <textarea id="rv" maxlength="1000" style="min-height:110px;margin:10px 0" placeholder="Sayt haqida fikringiz…">${esc(mine ? mine.text : '')}</textarea><button class="btn" onclick="saveReview()">Yuborish</button></div></div>
  <h2 style="margin-top:28px">Foydalanuvchilar fikrlari</h2>
  <div class="grid">${d.list.map(r => `<div class="card"><div class="row sp"><b>${esc(r.name)}</b><span class="muted">${esc(r.created_at.slice(0, 10))}</span></div><div class="stars">${stars(r.rating)}</div><p style="margin:6px 0 0">${esc(r.text)}</p></div>`).join('') || '<div class="card muted">Hali fikr yo\'q — birinchi bo\'ling!</div>'}</div>`;
  pickStar(mine ? mine.rating : 0);
}
async function saveReview() {
  try { await api('/reviews', { body: { rating: RV, text: $('#rv').value } }); reviews(); }
  catch (e) { setErr(e.message); }
}
async function delReview(id) { if (confirm('Fikr o\'chirilsinmi?')) { await api('/admin/reviews/' + id, { method: 'DELETE' }); adminView('reviews'); } }

// ---------- Admin ----------
const TEMPLATES = {
  reading: { parts: [{ title: 'Part 1', text: 'Matn…', questions: [{ q: 'Savol?', options: ['A', 'B', 'C', 'D'], answer: 0 }] }] },
  listening: { parts: [{ title: 'Part 1', script: 'Tinglash matni (brauzer ovozi o\'qiydi)…', audioUrl: '', questions: [{ q: 'Savol?', options: ['A', 'B', 'C', 'D'], answer: 0 }] }] },
  writing: { tasks: [{ prompt: 'Task matni…', minWords: 120 }] },
  speaking: { parts: [{ prompt: 'Savol…', seconds: 60 }] }
};
async function adminView(tab = 'stats') {
  header();
  const tabs = [['stats', 'Statistika'], ['users', 'Foydalanuvchilar'], ['results', 'Natijalar'], ['tests', 'Testlar'], ['reviews', 'Fikrlar']];
  app.innerHTML = `<h1>Admin panel</h1><div class="tabs">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" onclick="adminView('${k}')">${l}</button>`).join('')}</div><div id="adm"></div>`;
  const box = $('#adm');
  if (tab === 'stats') {
    const s = await api('/admin/stats');
    const chart = (rows, label) => { const mx = Math.max(1, ...rows.map(r => r.c)); return `<div class="chart">${rows.map(r => `<div style="height:${r.c / mx * 100}%" title="${r.d}: ${r.c}"><span>${r.c}</span></div>`).join('') || '<span class="muted">Ma\'lumot yo\'q</span>'}</div><p class="muted">${label} (oxirgi 14 kun)</p>`; };
    box.innerHTML = `<div class="grid g4">${[['Foydalanuvchilar', s.users], ['Topshirilgan testlar', s.attempts], ['Bugun faol', s.activeToday], ['Testlar bazasi', s.tests], ['Fikrlar soni', s.reviews], ['O\'rtacha baho', s.avgRating + ' ★']].map(([l, v]) => `<div class="card"><p class="stat">${v}</p><span class="muted">${l}</span></div>`).join('')}</div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Urinishlar</h3>${chart(s.daily, 'Kunlik topshirilgan testlar')}</div><div class="card"><h3>Ro'yxatdan o'tganlar</h3>${chart(s.signups, 'Kunlik yangi foydalanuvchilar')}</div></div>
    <div class="card" style="margin-top:14px"><h3>Bo'limlar bo'yicha</h3><table><tr><th>Bo'lim</th><th>Urinishlar</th><th>O'rtacha ball</th><th>Eng yuqori</th></tr>${s.bySection.map(r => `<tr><td><span class="tag ${r.section}">${SEC[r.section][0]}</span></td><td>${r.attempts}</td><td>${r.avg}</td><td>${r.best}</td></tr>`).join('')}</table></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Darajalar taqsimoti</h3><table>${s.levels.map(l => `<tr><td>${esc(l.level)}</td><td>${l.c}</td></tr>`).join('')}</table></div>
    <div class="card"><h3>Eng faol foydalanuvchilar</h3><table>${s.topUsers.map(u => `<tr><td>${esc(u.name)}</td><td>${u.attempts} ta</td><td>${u.avg} ball</td></tr>`).join('')}</table></div></div>
    <div class="card" style="margin-top:14px"><h3>Eng qiyin testlar (o'rtacha ball bo'yicha)</h3><table>${s.hardest.map(t => `<tr><td>${esc(t.title)}</td><td>${SEC[t.section][0]}</td><td>${t.attempts} urinish</td><td>${t.avg}</td></tr>`).join('')}</table></div>`;
  } else if (tab === 'users') {
    const u = await api('/admin/users');
    box.innerHTML = `<div class="card tablewrap"><table><tr><th>Ism</th><th>Email</th><th>Rol</th><th>Urinish</th><th>O'rtacha</th><th>Ro'yxatdan</th><th>Oxirgi faollik</th><th></th></tr>${u.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td>${x.role}</td><td>${x.attempts}</td><td>${x.avg ?? '—'}</td><td>${esc(x.created_at.slice(0, 10))}</td><td>${esc((x.last_active || '—').slice(0, 16))}</td><td>${x.role === 'user' ? `<button class="btn alt" onclick="delUser(${x.id})">O'chirish</button>` : ''}</td></tr>`).join('')}</table></div>`;
  } else if (tab === 'results') {
    const r = await api('/admin/results');
    box.innerHTML = `<div class="card tablewrap"><table><tr><th>Foydalanuvchi</th><th>Bo'lim</th><th>Test</th><th>Ball</th><th>Daraja</th><th>Sana</th></tr>${r.map(x => `<tr style="cursor:pointer" onclick="openResult(${x.id})"><td>${esc(x.name)}<div class="muted">${esc(x.email)}</div></td><td><span class="tag ${x.section}">${SEC[x.section][0]}</span></td><td>${esc(x.title || '—')}</td><td>${x.score}</td><td>${esc(x.level)}</td><td>${esc(x.created_at.slice(0, 16))}</td></tr>`).join('')}</table></div>`;
  } else if (tab === 'reviews') {
    const d = await api('/reviews');
    box.innerHTML = `<div class="card tablewrap"><table><tr><th>Foydalanuvchi</th><th>Baho</th><th>Fikr</th><th>Sana</th><th></th></tr>${d.list.map(r => `<tr><td>${esc(r.name)}</td><td class="stars">${stars(r.rating)}</td><td>${esc(r.text)}</td><td>${esc(r.created_at.slice(0, 10))}</td><td><button class="btn alt" onclick="delReview(${r.id})">O'chirish</button></td></tr>`).join('')}</table></div>`;
  } else {
    const ts = await api('/tests');
    box.innerHTML = `<div class="card"><h3>Yangi test qo'shish</h3><div id="err"></div>
      <label for="ns">Bo'lim</label><select id="ns" onchange="tpl()">${ORDER.map(k => `<option value="${k}">${SEC[k][0]}</option>`).join('')}</select>
      <label for="nt">Nomi</label><input id="nt" placeholder="Reading Mock 2">
      <label for="nc">Kontent (JSON)</label><textarea id="nc" style="font-family:monospace;min-height:220px"></textarea>
      <div class="row" style="margin-top:14px"><button class="btn" onclick="addTest()">Qo'shish</button></div></div>
      <div class="card tablewrap" style="margin-top:14px"><table><tr><th>ID</th><th>Bo'lim</th><th>Nomi</th><th></th></tr>${ts.map(t => `<tr><td>${t.id}</td><td><span class="tag ${t.section}">${SEC[t.section][0]}</span></td><td>${esc(t.title)}</td><td><button class="btn alt" onclick="delTest(${t.id})">O'chirish</button></td></tr>`).join('')}</table></div>`;
    tpl();
  }
}
function tpl() { $('#nc').value = JSON.stringify(TEMPLATES[$('#ns').value], null, 2); }
async function addTest() {
  try { await api('/admin/tests', { body: { section: $('#ns').value, title: $('#nt').value, content: JSON.parse($('#nc').value) } }); adminView('tests'); }
  catch (e) { setErr(e.message); }
}
async function delTest(id) { if (confirm('Test o\'chirilsinmi?')) { await api('/admin/tests/' + id, { method: 'DELETE' }); adminView('tests'); } }
async function delUser(id) { if (confirm('Foydalanuvchi va uning natijalari o\'chirilsinmi?')) { await api('/admin/users/' + id, { method: 'DELETE' }); adminView('users'); } }

// ---------- Start ----------
(async () => {
  if (S.token) { try { S.user = await api('/me'); return home(); } catch {} }
  auth('login');
})();
