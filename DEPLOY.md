# Deploy AVIU website to Vercel

This is a **Vite + React SPA** with a few **Vercel serverless functions** in `api/`.
The repository root is the project root (`package.json`, `vercel.json` and `api/` all live here).

## Vercel project settings

1. Import the Git repo.
2. **Root Directory**: leave empty (the repository root).
3. Framework Preset: **Vite**. Build Command `npm run build`, Output Directory `dist`, Install Command `npm install`.
4. Add the environment variables you need (see `.env.example`). The site builds and runs without any of them.
5. Redeploy.

The site uses normal paths (`/study`, `/about/leadership`). `vercel.json` rewrites every path that is not an
API call or a file to `/index.html`, so deep links and refreshes work. Old `/#/study` bookmarks are upgraded
to `/study` automatically.

## Check locally before deploying

```bash
npm install
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm run build       # production build into dist/
npm run preview     # serves dist/ at http://localhost:4173
```

`npm run preview` serves only the static site; the `api/` functions run on Vercel (or with `npx vercel dev`).

## AVIU Learn (e-learning system, `/learn`)

Students and lecturers sign in at `/learn`. Everything is stored in the same **Upstash Redis** database
as applications, through one function, `api/learn.js`.

1. Connect Upstash Redis in Vercel (Storage → Marketplace → Upstash Redis) if it is not connected yet.
2. Set `LMS_ADMIN_EMAILS` to the ICT office email(s), for example `ict@aviu.ac.ug`, then redeploy.
3. Register at `/learn` with that email: the account becomes an **administrator**.
4. Lecturers register normally; an administrator gives them the **Lecturer** role under *Users*.
5. Lecturers create courses (draft → publish), add modules, assignments, quizzes and announcements.
   An optional enrolment key limits who can join a course.

Without Redis, `/learn` shows a "not set up yet" message instead of losing data.
Locally, `npm run dev` serves the API with temporary in-memory data (set `LMS_ADMIN_EMAILS` in the shell first).
Security: scrypt-hashed passwords, HttpOnly session cookies (14 days), same-site request checks, rate-limited
sign-in, role and enrolment checks on every action.

Optional extras (each works on its own; without it, everything else still works):
- **File uploads**: connect a **Vercel Blob** store (Vercel → Storage → Blob → connect to this project). Vercel adds
  `BLOB_READ_WRITE_TOKEN`. Students can then upload their work, and lecturers can attach briefs and readings
  (PDF, Office, text, images, zip; up to 3 MB each). Without it, students paste a Google Drive / OneDrive link.
  Uploaded files sit at long random addresses that only course members are shown.
- **Email notifications**: set `RESEND_API_KEY` and `LMS_FROM_EMAIL` (for example `AVIU Learn <learn@aviu.ac.ug>`,
  on a domain verified in Resend). Students get an email for new announcements, new assignments and marked work,
  and can switch this off under *My account*. Set `SITE_URL` (for example `https://aviu.ac.ug`) so links in emails
  point at the right address.
- **Live classes**: lecturers paste a Zoom, Google Meet or Teams link in course *Settings*; students get a *Join* button.

Each course also has a **Calendar** tab with every deadline and an *Add to my calendar* (.ics) download, and
assignments can have a **marking guide (rubric)** that lecturers mark criterion by criterion.

## Website chat assistant

The chat bubble posts to `/api/chat` (`api/chat.js`), which calls Google Gemini with `GEMINI_API_KEY`.
The key stays on the server and is never sent to visitors. Optionally set `GEMINI_MODEL` to choose a model.

The assistant's instructions are written in `src/lib/siteKnowledge.ts`. `npm run build` copies them into
`api/_knowledge.js` (generated, committed) so they live on the server: the browser sends only the conversation.
After editing programmes or the instructions, run `npm run build` (or `npm run build:chat`) and commit `api/_knowledge.js`.
`/api/chat` allows 20 messages per 10 minutes and 200 per day per visitor; `/api/forms` 8 and `/api/apply` 5 per 10 minutes.
These limits are shared across servers when Upstash Redis is connected, otherwise they count per server instance.
Without a key the assistant still answers common questions (admissions, fees, campus, nursing, research)
from built-in replies.

## Home page hero video (optional, self-hosted)

The home page hero plays the YouTube campus video silently in the background after the page loads,
and "See AVIU in action" opens it with sound in a pop-up.

To play your own file behind the hero text instead of YouTube:
1. Export a short clip (10-20 s, 1280x720, no audio, under about 4 MB) as MP4 (H.264).
   Optionally also export a WebM copy.
2. Put the file(s) in `public/videos/` (for example `public/videos/campus-hero.mp4`).
3. In `src/pages/Home.tsx` set `HERO_VIDEO_SRC = '/videos/campus-hero.mp4'`
   (and `HERO_VIDEO_WEBM` if you made one).

Visitors who have reduced-motion or Data Saver turned on still see the photo only.

## Things you fill in (all optional; nothing shows until you do)

| What | Where | Effect |
|---|---|---|
| Social media pages | `src/data/university.ts` → `universityInfo.social` (paste the full page addresses) | Footer icons appear, only for the ones you fill in |
| NCHE licence number / certificate link | `universityInfo.accreditation` | Shown in the footer |
| Fee schedule | `feeSchedule` (bottom of `university.ts`) and `feesLastUpdated` | The Fees page shows the table and hides "coming soon" |
| Staff photos | Drop files in `src/assets/staff/` named after the person (see the README there) | Photo replaces the initials automatically |
| News stories | Add an item to `newsItems` in `university.ts` (unique `id`) | Gets its own page at `/news/<id>`; add it to `public/sitemap.xml` too |

## Contact form + newsletter (server side)

Both post to `/api/forms` (`api/forms.js`). In Vercel → Settings → Environment Variables set either:
- `RESEND_API_KEY` and `FORMS_TO_EMAIL` (optional `FORMS_FROM_EMAIL`), or
- `FORMS_WEBHOOK_URL` (Zapier, Make or Slack).

Until one is set, the forms open the visitor's email app with the message filled in, and tell them to press Send.

The same function also receives campus visit / open day bookings (`/admissions/campus-visits`), access to
information requests (`/access-to-information`), complaints and appeals (`/students/appeals-complaints`) and gift
pledges (`/giving`). Each arrives with its own email subject so the right office can pick it up.

## Application tracking (`/admissions/track`)

Applicants enter their reference number and the email they applied with to see their status. Admissions sets the
status with the `ADMIN_TOKEN` (the same one used to download applications):

```
curl -X POST https://<your-site>/api/applications \
  -H "Authorization: Bearer <ADMIN_TOKEN>" -H "Content-Type: application/json" \
  -d '{"reference":"AVIU-2026-00001","status":"offer","note":"Your letter has been emailed."}'
```

Statuses: `new`, `reviewing`, `incomplete`, `offer`, `waitlist`, `unsuccessful`, `withdrawn`. The CSV download now also
has `status`, `updated_at` and `note` columns.

## Visitor statistics

Set `VITE_GA_MEASUREMENT_ID` (a Google Analytics 4 ID like `G-XXXXXXXXXX`). It only runs after a visitor accepts all cookies.
