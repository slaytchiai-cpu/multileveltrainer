# Multilevel Trainer

Node.js + Express + SQLite backend, oddiy HTML/JS frontend. Listening, Reading, Writing, Speaking va to'liq Mock testlar; Claude AI Writing/Speaking ni tekshiradi; Admin panel statistikasi bilan.

## Ishga tushirish
1. Node.js 18+ o'rnating (nodejs.org).
2. Papkada terminal oching:
   npm install
   copy .env.example .env      (Mac/Linux: cp .env.example .env)
3. `.env` ichida `ANTHROPIC_API_KEY` (console.anthropic.com dan), `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` ni to'ldiring.
4. `npm start` va brauzerda http://localhost:3000 oching.

Admin: `.env` dagi ADMIN_EMAIL / ADMIN_PASSWORD bilan kiring — tepada "Admin panel" paydo bo'ladi.

## Muhim
- Ma'lumotlar `data.db` faylida saqlanadi (zaxira nusxa oling).
- Namuna testlar kichik. Haqiqiy testlarni Admin panel → Testlar bo'limida JSON orqali qo'shing.
- Speaking: brauzerning ovoz tanish funksiyasi (Chrome) matn qiladi, AI shu matnni baholaydi. Talaffuz (accent) baholanmaydi.
- Listening: audio brauzer ovozi bilan o'qiladi yoki `audioUrl` ga mp3 havola bering.
- Ball: har bo'lim 0-75; B1 38-50, B2 51-64, C1 65-75 (taxminiy chegaralar, rasmiy shkalaga moslab server.js dagi `levelOf` ni o'zgartiring).
- Internetga chiqarishda HTTPS (nginx/Render/Railway) va kuchli JWT_SECRET ishlating. Mikrofon faqat HTTPS yoki localhost da ishlaydi.

## Yangi: Fikr-mulohazalar
Foydalanuvchilar "Fikrlar" bo'limida 1–5 yulduz va matn yozadi (har kim bitta fikr, qayta yozsa yangilanadi). Fikrlar serverdagi bazada saqlanadi va hammaga ko'rinadi. Admin panelda "Fikrlar" bo'limida o'chirish mumkin.
