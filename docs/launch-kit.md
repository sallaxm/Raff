# Raff spring launch kit

Everything you need to seed, announce and run Raff for the spring semester.
Links use `https://raff-wine.vercel.app`. If you add a custom domain, swap it in everywhere.

---

## 1. Dashboard to-dos (you)

### Vercel (project "raff")
- [ ] **Settings → Environment Variables:** add `NEXT_PUBLIC_CONTACT_EMAIL` (the inbox for feedback and takedown requests). Redeploy afterwards, because `NEXT_PUBLIC_*` values are baked in at build time.
- [ ] **Settings → Environment Variables → `SUPABASE_SERVICE_ROLE_KEY` → Edit → mark as Sensitive.** Sensitive values can't be read back from the dashboard. This key bypasses every database rule, so treat it like a root password.
- [ ] **Settings → Cron Jobs:** after this PR deploys, check that `/api/health` is listed (daily). It keeps the free Supabase project from pausing.

### Optional custom domain
1. Vercel → project **raff** → Settings → Domains → add the domain and follow the DNS steps.
2. Vercel → Environment Variables → add `NEXT_PUBLIC_SITE_URL=https://yourdomain` → redeploy. Share previews, the sitemap and email links then use it.
3. Supabase → Authentication → URL Configuration:
   - **Site URL:** `https://yourdomain`
   - **Redirect URLs:** add `https://yourdomain/auth/callback` and `https://yourdomain/**`. Keep the `raff-wine.vercel.app` entries until you're sure nobody uses the old address.
4. Send yourself a password reset and check the link opens on the new domain.

### Moderators (at least 2 trusted people)
They sign up on Raff first, then you run this in **Supabase → SQL Editor**, with their real emails:

```sql
update public.profiles p
set role = 'mod'
from auth.users u
where u.id = p.id
  and u.email in ('friend1@udst.edu.qa', 'friend2@udst.edu.qa');

-- check
select u.email, p.role from public.profiles p join auth.users u on u.id = p.id
where p.role in ('mod', 'admin');
```

Mods see **Moderator panel** in the sidebar. Agree on a rule of thumb: approve within 24 hours, and hide anything reported as a leaked exam until it's checked.

---

## 2. Seed these 15 courses first

Goal: **3+ good files each before going public**, so the first students who arrive find something.
Ranked by how many UDST bachelor study plans include the course (a stand-in for enrolment; Raff has no real enrolment numbers).

| # | Course | Why | Link |
|---|--------|-----|------|
| 1 | COMM 1010 English Communication I | Required in 34 programs | https://raff-wine.vercel.app/course/9a3a4d3d-4fba-4915-bbf7-2290c4e825be |
| 2 | COMM 1020 English Communication II | Required in 31 programs | https://raff-wine.vercel.app/course/0849db7b-366b-40ea-b143-8b036659ae1a |
| 3 | EFFL 1003 Experiential Learning & Entrepreneurship | Required in 24 programs | https://raff-wine.vercel.app/course/691d4580-f5df-4c44-839e-89aeae41bdfb |
| 4 | MATH 1030 Calculus I | Required in 16 programs | https://raff-wine.vercel.app/course/42819eeb-a417-42bc-9844-d0c9168b6a74 |
| 5 | MATH 2002 Quantitative Designs & Statistics | Required in 13 programs | https://raff-wine.vercel.app/course/4b2209ac-b10b-4973-8a5e-45b92307fbbe |
| 6 | PHYS 1020 General Physics I | Required in 12 programs | https://raff-wine.vercel.app/course/54986821-770a-448d-906e-e09b80d52e22 |
| 7 | MATH 2010 Calculus II | Required in 11 programs | https://raff-wine.vercel.app/course/498b93c3-f3a1-4601-8b1b-f84f407c74ef |
| 8 | RSST 1001 Qualitative Designs & Analyses | Required in 11 programs | https://raff-wine.vercel.app/course/d2043d88-5b04-4e5a-b3bb-144d4b606c2a |
| 9 | CHEM 1010 General Chemistry I | Required in 10 programs | https://raff-wine.vercel.app/course/367da076-c09a-43f5-9019-62eff7dfebbe |
| 10 | PHYS 1040 General Physics II | Required in 10 programs | https://raff-wine.vercel.app/course/c169664c-07e5-496b-a41f-5fa46f9c23ab |
| 11 | MATH 3030 Probability & Statistics | Required in 9 programs | https://raff-wine.vercel.app/course/3a11992f-9f1a-4c5d-802d-a4c00475b45e |
| 12 | MATH 3020 Differential Equations | Required in 9 programs | https://raff-wine.vercel.app/course/d618b47e-bdb1-4c37-8534-7101347a7539 |
| 13 | BIOL 1110 Anatomy & Physiology I | Required in 8 health programs | https://raff-wine.vercel.app/course/563b51f7-b15a-4d9a-8175-ac6d65877bb2 |
| 14 | GARC 1001 Qatar History & Society | Gen-ed option in 27 programs | https://raff-wine.vercel.app/course/e03a7f5e-d0f6-4e9d-9300-707a42b07f04 |
| 15 | SSHA 1003 Introductory Psychology | Gen-ed option in 22 programs | https://raff-wine.vercel.app/course/5986e7c0-9429-4cbd-a368-72287f7c7bfe |

**What "good" looks like:** lecture notes for a full unit, a midterm or final study guide, worked examples from problem sets, a formula sheet. Not: slides copied from Moodle, unreleased exams, or answer keys.

Track progress with this query (Supabase → SQL Editor):

```sql
select c.code, c.name, coalesce(n.resource_count, 0) as files
from public.courses c
left join public.course_resource_counts n on n.course_id = c.id
where c.code in ('COMM1010','COMM1020','EFFL1003','MATH1030','MATH2002','PHYS1020','MATH2010',
                 'RSST1001','CHEM1010','PHYS1040','MATH3030','MATH3020','BIOL1110','GARC1001','SSHA1003')
order by files, c.code;
```

---

## 3. Course champion message (send to 5–10 friends)

> Hey [name]! I'm launching something before spring starts and I'd love your help 🙏
>
> It's called **Raff**: a site where UDST students share their own notes, study guides and worked examples, sorted by course code. You type MATH1030 and see everything people shared for it.
>
> I'm looking for a few "course champions" before it goes public. You'd upload **3 things you made yourself** for a course you aced (notes, a study guide, a formula sheet, worked examples).
>
> What you get:
> • Up to **+10 credits per file** when it's approved, plus a **+10 bonus** on your first
> • More credits **every time someone downloads** your file
> • Your stuff helps the next batch taking the course
>
> Only your own work, no exams or answer keys. Takes about 10 minutes:
> 1. Sign up with your UDST email: https://raff-wine.vercel.app/profile
> 2. Upload here: https://raff-wine.vercel.app/upload
>
> Which course are you best at? I'll send you its page 😄

**Follow-up after they agree:**

> Amazing, thank you! Here's the page for [COURSE CODE]: [course link]
> Tap Upload on that page and it's already filed under the right course. Big scanned PDFs: run them through any free "compress PDF" site first (limit is 50 MB).

---

## 4. WhatsApp messages for course group chats

Always link the **course page**, not the home page. The preview shows the course code, name and file count.
Post after the course has 3+ files, so people don't land on an empty page.

**Calculus I (MATH 1030)**
> Anyone else dreading Calc I? 😅 Some of us put our notes and worked examples on Raff, all filed under MATH1030:
> https://raff-wine.vercel.app/course/42819eeb-a417-42bc-9844-d0c9168b6a74
> It's free: you get 10 credits every week. If you have good notes of your own, upload them and you earn credits too.

**English Communication I (COMM 1010)**
> For COMM1010: there are study guides and essay-structure notes from people who already passed it here 👇
> https://raff-wine.vercel.app/course/9a3a4d3d-4fba-4915-bbf7-2290c4e825be
> Free with your UDST email, 10 credits refill every Sunday.

**General Physics I (PHYS 1020)**
> PHYS1020 people: worked examples and formula sheets from students who took it last term:
> https://raff-wine.vercel.app/course/54986821-770a-448d-906e-e09b80d52e22
> If you made a good formula sheet, share it there. You earn credits every time someone opens it.

**Statistics (MATH 2002)**
> MATH2002 notes + worked examples, all in one place:
> https://raff-wine.vercel.app/course/4b2209ac-b10b-4973-8a5e-45b92307fbbe
> Free credits every week, no payment, nothing to install.

**Template for any course**
> [CODE] notes and study guides from students who already took it 👇
> [course link]
> Sign up with your UDST email for 10 free credits a week. Upload your own notes to earn more.

Tips: one post per group, answer questions yourself, don't spam. Course group admins are often fine with it if you ask first.

---

## 5. Instagram (@raff or similar)

Visual style: the pink → purple → blue Raff gradient, white rounded cards, iOS-style screenshots, big bold course codes.

### Post 1: What is Raff (carousel, 4 slides)
- **Slide 1:** "Notes for every UDST course. Shared by students who already took it."
- **Slide 2:** Screenshot of searching "MATH1030" → the course page. "Type your course code. See what's been shared."
- **Slide 3:** "Notes · Study guides · Worked examples · Formula sheets"
- **Slide 4:** "Free. 10 credits every week. Link in bio."

**Caption:** Raff is where UDST students share what they wrote while studying, filed by course code. Free every week. Only students' own work: no leaked exams, no paid answers. Link in bio 🔗 #UDST #Qatar #studytok

### Post 2: How credits work (carousel, 3 slides)
- **Slide 1:** "How Raff credits work 💳" (wallet card graphic showing 10)
- **Slide 2:** "Every Sunday you're topped up to **10 credits**. A file costs **2–5** depending on length."
- **Slide 3:** "Upload your own notes → **up to +10** when approved, **+10 bonus** on your first, and credits **every time someone downloads it**."

**Caption:** No payments, ever. Credits have no cash value. Share good notes and you'll never run out 📚

### Post 3: Find notes in 5 seconds (single image or carousel)
Phone screenshot sequence: home → type "PHYS1020" → course page with files.
**Text:** "PHYS1020? Calc II? COMM1010? Type the code. That's it."
**Caption:** Every UDST course, every program's study plan, year by year. Find yours 👉 link in bio

### Post 4: Course champions wanted (story + post)
**Text:** "Aced a course? Be its champion 🏆 Upload 3 things you made. Earn credits. Help the next batch."
**Caption:** We're looking for students to seed Raff before spring. DM us your best course 👇

### Reel 1: "Find notes by course code" demo (15–20 s)

| Time | On screen | Voiceover / text |
|------|-----------|------------------|
| 0–2 s | You, stressed, holding a phone. Text: "Calc I starts Sunday 😭" | "Calc I starts Sunday and I have nothing." |
| 2–5 s | Screen recording: open Raff, tap search | "Open Raff…" |
| 5–8 s | Type **MATH1030**, tap the course | "…type the course code…" |
| 8–12 s | Scroll notes, study guide, worked examples. Tap **Get 3** | "…and there's everything people shared from last term." |
| 12–15 s | Wallet card shows 10 credits | "10 free credits every week." |
| 15–18 s | End card with the gradient: "raff-wine.vercel.app · link in bio" | "Link in bio." |

Audio: a trending lo-fi or "it's that easy" sound. Keep captions on, since most people watch muted.

### Reel 2: "Your notes are worth credits" (20–25 s)

| Time | On screen | Voiceover / text |
|------|-----------|------------------|
| 0–3 s | Messy desk, notebook full of notes. Text: "POV: you have amazing notes and they're just sitting there" | — |
| 3–7 s | Scan notes with the iPhone Notes scanner → PDF | "Scan them…" |
| 7–12 s | Raff upload: pick course, choose **Notes**, tick the box, Upload | "…upload to Raff under your course…" |
| 12–17 s | Animated counter: "+8 approved · +10 first upload bonus" | "…get credits when it's approved…" |
| 17–21 s | Notification-style pop-ups: "+2", "+2", "+2" | "…and every time someone downloads it." |
| 21–25 s | End card: "Only your own work. Link in bio." | "Share smart. Link in bio." |

---

## 6. Weekly usage check (5 minutes, every Sunday)

Supabase free plan limits: **1 GB file storage**, **5 GB egress (bandwidth) a month**. We move files to Cloudflare R2 at about **700 MB storage** or when bandwidth gets close to **5 GB in a month**.

1. **Supabase dashboard → your organization → Usage.** Pick the current billing cycle and note:
   - **Storage size** (file storage)
   - **Egress** (bandwidth; downloads are most of it)
   - **Database size** (free limit 500 MB; Raff is tiny, so just glance)
2. Or run this in **SQL Editor** for exact storage numbers:

```sql
select count(*) as files,
       pg_size_pretty(sum((metadata->>'size')::bigint)) as total,
       round(sum((metadata->>'size')::bigint) / 1024.0 / 1024, 1) as total_mb,
       pg_size_pretty(max((metadata->>'size')::bigint)) as biggest
from storage.objects
where bucket_id = 'resources';

-- downloads this month (each one is roughly one file's size in bandwidth)
select count(*) as downloads_this_month,
       pg_size_pretty(sum((o.metadata->>'size')::bigint)) as approx_file_bandwidth
from public.downloads d
join public.resources r on r.id = d.resource_id
left join storage.objects o on o.bucket_id = 'resources' and o.name = r.storage_path
where d.created_at >= date_trunc('month', now());
```

3. Write the numbers in a note each week (date · storage MB · egress GB). When the trend says you'll cross the line within a month, start the R2 move. It's mostly the storage calls in `src/app/upload/UploadForm.tsx`, `src/app/api/download/[id]/route.ts`, `src/app/api/resource-preview/[id]/route.ts` and `src/app/api/mod/resource/[id]/route.ts`. R2 has no egress fees.
4. Also check **Authentication → Users** for sign-up numbers, and **Vercel → Analytics** for visitors (sign-ups show as visits to `/welcome`).

Note: the "approx_file_bandwidth" figure undercounts. Previews, re-opens and the website itself also use egress, so trust the dashboard's Egress number for the 5 GB line.

---

## 7. Ground rules

- **No payments of any kind** until Raff has a commercial registration (CR) and an e-commerce licence. No paid credits, tips, donations links, ads or "premium". Credits have no cash value (Terms §2).
- Only students' own work. Hide first, ask questions later for anything reported as a leaked exam.
- Keep the 50 MB upload limit. Ask people to compress big scanned PDFs.
