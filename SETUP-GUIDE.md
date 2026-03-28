# Commission Tracker — Setup Guide
## ₹0 Cost | 15 Minutes | No Coding Required

---

## STEP 1: Create a Supabase Account (FREE)

1. Go to **https://supabase.com**
2. Click **"Start your project"** → Sign up with **Google**
3. Click **"New Project"**
   - Project name: `commission-tracker`
   - Database password: Type any password and save it somewhere
   - Region: **South Asia (Mumbai)**
   - Click **"Create new project"**
4. Wait 1-2 minutes

## STEP 2: Setup Database

1. Click **"SQL Editor"** in the left sidebar
2. Click **"New Query"**
3. Open the file `supabase-setup.sql` from this project
4. **Copy ALL the text** → **Paste** into the SQL Editor
5. Click the green **"Run"** button
6. You should see "Success"

## STEP 2b: Create Storage Bucket (for attachments)

1. Click **"Storage"** in the left sidebar
2. Click **"New Bucket"**
3. Name: `attachments`
4. Toggle **"Public bucket"** to ON
5. Click **"Create bucket"**
6. Click on the `attachments` bucket → Click **"Policies"** tab
7. Click **"New Policy"** → Choose **"For full customization"**
8. Policy name: `Allow all`
9. Allowed operations: Check ALL (SELECT, INSERT, UPDATE, DELETE)
10. Target roles: leave as default
11. USING expression: `true`
12. WITH CHECK expression: `true`
13. Click **"Review"** → **"Save policy"**

## STEP 3: Copy Your Keys

1. Click **"Settings"** (gear icon) in the left sidebar
2. Click **"API"**
3. Copy and save:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: `eyJ...` (long string)

## STEP 4: Create GitHub Account & Upload

1. Go to **https://github.com** → Sign up (free)
2. Click **"+"** → **"New repository"**
3. Name: `commission-tracker`, keep Public
4. Click **"Create repository"**
5. Click **"uploading an existing file"**
6. **Drag ALL project files/folders** into the upload area
   - Include: `package.json`, `next.config.mjs`, `jsconfig.json`, `.gitignore`, `src/` folder
   - Skip: `SETUP-GUIDE.md`, `supabase-setup.sql`, `.env.local.example`
7. Click **"Commit changes"**

## STEP 5: Deploy on Vercel (FREE)

1. Go to **https://vercel.com** → Sign up with **GitHub**
2. Click **"Add New..."** → **"Project"**
3. Find `commission-tracker` → Click **"Import"**
4. **Add Environment Variables:**

   | Name | Value |
   |------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Project URL from Step 3 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your anon key from Step 3 |

5. Click **"Deploy"**
6. Wait 2-3 minutes
7. 🎉 **Your website is live!** You get a URL like `commission-tracker.vercel.app`

---

## YOU'RE DONE! 🎉

### Login Credentials:
| Username | Password | Role | College |
|----------|----------|------|---------|
| `admin` | `admin123` | Admin (you) | All colleges |
| `staff_mca` | `pass123` | Staff | BR MCA |
| `staff_agri1` | `pass123` | Staff | GNT BR AG POLY |
| `staff_agri2` | `pass123` | Staff | NRPM BR AG POLY |

### First Things to Do:
1. Login as **admin** → Settings → **Change your password**
2. **Reset staff passwords** for each staff member
3. Share the URL + credentials with your 3 staff

### Storage Capacity (FREE):
- **Database**: 500MB — enough for 10,000+ students (text only)
- **File Storage**: 1GB — enough for ~1,000 payment proof attachments
- **Total Cost**: ₹0

### If You Need More Storage Later:
- Supabase Pro: $25/month (~₹2,100) — 8GB database + 100GB file storage
- But the free tier should last you a very long time