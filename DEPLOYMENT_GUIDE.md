# Deployment Guide

How to deploy the site on [Render](https://render.com). Express serves both the API and the built frontend, so the whole site is one Render web service, defined in `render.yaml`.

The live site is already set up this way: merging a pull request into `main` deploys it. You need these steps only to create the service again, to deploy a copy of the site, or to change its domain.

## Prerequisites

- A GitHub account with access to the repository
- A Render account that can create paid services (`render.yaml` uses the `pro` plan)
- Optional: a custom domain

---

## Step 1: Merge Your Changes into `main`

Render builds what is on GitHub, not your local files. Merge everything you want to deploy into `main` through a pull request first; [CONTRIBUTING.md](CONTRIBUTING.md) describes the workflow.

---

## Step 2: Create the Render Service

### Option A: Blueprint (Recommended)

1. Go to the [Render Dashboard](https://dashboard.render.com)
2. Click **"New"** → **"Blueprint"**
3. Connect the GitHub repository. Render finds `render.yaml` and reads the service settings from it
4. Enter a value for `CORS_ORIGINS` when asked (see Step 3)
5. Click **"Apply"**

### Option B: Manual Setup

1. Click **"New"** → **"Web Service"**
2. Connect the GitHub repository
3. Enter the same settings as `render.yaml`:
   - **Name:** `asuhockey`
   - **Language:** `Node`
   - **Branch:** `main`
   - **Region:** Oregon
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `node server.js`
   - **Plan:** Pro
   - **Health check path:** `/healthz`
4. Add the environment variables from Step 3
5. Create the service

---

## Step 3: Set Environment Variables

A Blueprint sets all of these except `CORS_ORIGINS`. For a manual setup, add them all in the Render dashboard under your service → **Environment**:

| Variable | Value |
|----------|-------|
| `NODE_VERSION` | `24.22.1` (must match `.node-version`, or `npm ci` stops) |
| `PUPPETEER_CACHE_DIR` | `/opt/render/project/puppeteer` |
| `NODE_ENV` | `production` |
| `PORT` | `5000` |
| `CORS_ORIGINS` | Your site's URL, for example `https://asuhockey.onrender.com` |

If the site's main address isn't `https://forksuppucks.com`, also set `SITE_BASE_URL` to that address, because the sitemap and the prerendered pages contain it.

[ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md) describes the optional variables, including the Sentry ones.

---

## Step 4: Verify the Deployment

These examples use `https://asuhockey.onrender.com`. Use the URL that Render shows for your service.

1. Wait for the build to finish. It installs Chrome and prerenders eight pages, so it takes several minutes
2. Open `https://asuhockey.onrender.com/healthz`, which should return `"status":"ok"`
3. Open `https://asuhockey.onrender.com/api/news`, which should return JSON
4. Open the site and work through the [checklist](#post-deployment-checklist)

---

## Step 5: Configure the Custom Domain (forksuppucks.com)

### In the Render Dashboard

1. Go to your service → **Settings** → **Custom Domains**
2. Click **"Add Custom Domain"**
3. Add `forksuppucks.com` and `www.forksuppucks.com`. Render may add the second one for you, as a redirect to the first
4. Render will show you a target hostname (like `asuhockey.onrender.com`)

### In Squarespace DNS

1. Log into [Squarespace Domains](https://account.squarespace.com/domains)
2. Click **forksuppucks.com** → **DNS Settings**
3. Add a record for the root domain (forksuppucks.com):

   ```
   Type: A
   Host: @
   Data: 216.24.57.1  (Render's IP - they may provide a different one)
   ```

4. Add a record for the www subdomain:

   ```
   Type: CNAME
   Host: www
   Data: asuhockey.onrender.com  (your Render URL)
   ```

### Finish the Setup

1. Update `CORS_ORIGINS` in the Render environment variables:

   ```
   CORS_ORIGINS=https://forksuppucks.com,https://www.forksuppucks.com
   ```

2. Wait for the DNS change to spread, usually 10-60 minutes

### Verify SSL

Render automatically provisions HTTPS certificates. After the DNS change has spread, visit:

- <https://forksuppucks.com>
- <https://www.forksuppucks.com>

---

## Troubleshooting

| Issue | What to check |
|-------|---------------|
| Build stops with a Node version error | `NODE_VERSION` must match `.node-version` |
| Build fails at another step | Read the build log, then run `npm ci && npm run build` locally |
| Build command in the dashboard differs from `render.yaml` | Set it to `npm ci && npm run build` |
| An API request returns an error | Check the service logs in Render, then `/api/status` for the state of each dataset |
| CORS errors | `CORS_ORIGINS` must contain the exact origin, including `https://`, with no trailing slash |
| Blank page | Check the browser console, then reload without the cache |

---

## Post-Deployment Checklist

- [ ] The site loads at its production URL
- [ ] Every page renders: Home, News, Schedule, Roster, Stats, Analytics, Recruiting and Alumni
- [ ] Schedule, Roster and Stats show data
- [ ] News articles appear
- [ ] The layout works on a phone
- [ ] The custom domain loads over HTTPS (if you set one up)
