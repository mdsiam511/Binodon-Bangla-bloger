# Binodon Bangladesh — Vercel + PostgreSQL

এই প্রজেক্টে দেওয়া মূল `index.html`-এর ডিজাইন রাখা হয়েছে। এর সঙ্গে PostgreSQL-ভিত্তিক API, user registration/login, প্রথম Admin setup, content CRUD, novel chapter management, server-side XP এবং বাস্তব heartbeat-ভিত্তিক online counter যোগ করা হয়েছে।

## কী কী আছে

- Public website: Games, Novels, Articles, search, theme, mini-game.
- User registration, login, logout; password hash করে সংরক্ষণ।
- Admin dashboard: `/admin` — Game/Novel/Article add, edit, publish/unpublish, delete.
- Novel chapter add/delete.
- Game launch link: Admin Panel-এ HTTPS URL যোগ করতে হবে। এই project game binary upload host করে না; playable game URL manage করে।
- XP: browser localStorage-এ আর authoritative XP রাখা হয় না; server/database-এ রাখা হয়। Share/mini-game XP দিনে একবার, novel read XP প্রতি novel-এ একবার।
- Online counter: browser heartbeat থেকে ৩ মিনিটের মধ্যে active session গোনা হয়; IP address সংরক্ষণ করা হয় না।
- Optional Telegram admin notifications: new user/content publish হলে bot notification.

## 1) PostgreSQL database তৈরি

Neon, Vercel Postgres-compatible provider, Supabase PostgreSQL বা অন্য PostgreSQL provider-এ একটি database তৈরি করো। Provider-এর connection string নাও।

## 2) Secret তৈরি

দুটি আলাদা random secret তৈরি করো (কমপক্ষে ৩২ অক্ষর)। Mac/Linux/Git Bash-এ:

```bash
openssl rand -base64 48
openssl rand -base64 48
```

একটি `AUTH_SECRET`, অন্যটি `ADMIN_SETUP_SECRET` হবে। এগুলো কাউকে পাঠাবে না, GitHub-এ commit করবে না, চ্যাটে paste করবে না।

## 3) Vercel Environment Variables

Vercel Project → Settings → Environment Variables-এ এগুলো যোগ করো:

| Variable | Value |
|---|---|
| `DATABASE_URL` | PostgreSQL provider-এর connection string |
| `AUTH_SECRET` | প্রথম random secret |
| `ADMIN_SETUP_SECRET` | দ্বিতীয় random secret |
| `TELEGRAM_BOT_TOKEN` | Optional; না থাকলে blank/omit |
| `TELEGRAM_ADMIN_CHAT_ID` | Optional; না থাকলে blank/omit |

সব deployment environment (Production, Preview, Development) যেগুলো দরকার সেখানে variables যোগ করো। এরপর redeploy করো। Build command `prisma generate && prisma db push` চালিয়ে schema তৈরি করবে।

## 4) GitHub-এ upload ও Vercel deploy

1. ZIP extract করো।
2. পুরো `binodon-bangladesh` folder-এর ভেতরের সব file GitHub repository-তে upload করো (root-এ `package.json`, `vercel.json`, `api/`, `prisma/`, `public/` থাকতে হবে)।
3. Vercel → Add New → Project → GitHub repository import করো।
4. Root Directory project-এর root folder রাখো; `public` folder নির্বাচন করবে না।
5. Environment Variables যোগ করে Deploy করো।

## 5) Starter content seed

প্রথম deployment-এর পরে নিজের কম্পিউটারে project folder খুলে:

```bash
npm install
```

একটি `.env` file তৈরি করে `DATABASE_URL` বসাও (এই ফাইল `.gitignore`-এ আছে):

```env
DATABASE_URL="তোমার PostgreSQL connection string"
```

তারপর চালাও:

```bash
npx prisma db push
npm run db:seed
```

এতে HTML-এ থাকা প্রাথমিক ৪টি game, ৮টি novel এবং ২টি article database-এ যোগ হবে। Seed command কেবল database খালি থাকলে content যোগ করে।

## 6) প্রথম Admin তৈরি

1. Deploy হওয়া সাইটে `/admin` খোলো।
2. `First Admin Setup` খুলে Vercel-এর `ADMIN_SETUP_SECRET`, username, email এবং কমপক্ষে ১২ অক্ষরের password দাও।
3. Admin তৈরি হলে স্বয়ংক্রিয়ভাবে login হবে।
4. সঙ্গে সঙ্গে Vercel Environment Variables থেকে `ADMIN_SETUP_SECRET` মুছে দাও এবং redeploy করো। Bootstrap route ইতিমধ্যে database-এ Admin থাকলে আর কাউকে তৈরি করতে দেবে না।

## 7) Game link / Novel chapters

Admin Dashboard থেকে Game যোগ/সম্পাদনা করে `Game launch URL`-এ HTTPS game URL দাও। Novel বেছে Chapter title ও chapter text যোগ করো। Image URL-ও HTTPS হতে হবে।

## Security notes

- `.env`, `.env.local`, `.vercel/`, `node_modules/` Git ignore করা আছে।
- Password bcrypt hash হয়ে সংরক্ষিত হয়; session cookie HttpOnly, Secure, SameSite=Lax।
- Admin API role-check করে। Public signup দিয়ে Admin role পাওয়া যায় না।
- XP amount client থেকে নেওয়া হয় না; server অনুমোদিত action অনুযায়ী fixed XP দেয়।
- Telegram credentials কেবল Vercel Environment Variables-এ রাখবে।
- Production-এ public launch-এর আগে provider dashboard-এ database backup, abuse/rate limiting, email verification এবং privacy/terms policy যোগ করা ভালো। এই starter-এ email verification ও automated rate limiting এখনো নেই।

## Local development

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

`.env`-এ `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_SETUP_SECRET` থাকতে হবে।
