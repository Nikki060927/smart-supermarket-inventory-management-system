# Hosting Smart Supermarket Inventory on Vercel

This guide provides step-by-step instructions for hosting the **Smart Supermarket Inventory Management System** frontend on **Vercel** with continuous deployment from **GitHub**.

---

## ðŸ—ï¸ Architecture Overview

| Component | Technology | Hosting Platform |
| :--- | :--- | :--- |
| **Frontend** | React 19 + Vite SPA | **Vercel** (Global Edge CDN) |
| **Backend** | Core Java 21 (`HttpServer`) + JDBC | Local PC (`localhost:8080`) / Cloud VM |
| **Database** | MySQL 8.0 Engine | Local MySQL Service / Cloud Database |

---

## Step 1: Push Project to GitHub

The local Git repository has already been initialized and committed on branch `main`.

1. Go to **[github.com/new](https://github.com/new)** and create a new repository (e.g. `smart-stationery-inventory`).
   - Keep it **Public** or **Private**.
   - Do **NOT** initialize with a README, .gitignore, or license (these already exist).

2. Link your remote repository and push your code:
   ```powershell
   git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/smart-stationery-inventory.git
   git push -u origin main
   ```

---

## Step 2: Import into Vercel

1. Log into your **[Vercel Dashboard](https://vercel.com/dashboard)** (or sign up with GitHub).
2. Click **Add New...** $\rightarrow$ **Project** (or visit [vercel.com/new](https://vercel.com/new)).
3. Find your `smart-stationery-inventory` repository and click **Import**.
4. Configure Project Settings:
   - **Framework Preset**: `Vite` (automatically detected)
   - **Root Directory**: Click **Edit** and choose `frontend` *(Essential: the React app is in `frontend/`)*
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `dist` (default)
5. *(Optional)* **Environment Variables**:
   - Add `VITE_API_BASE_URL` with your public backend URL (e.g., Pinggy or cloud backend URL).
   - If left blank, you can easily configure the backend URL at runtime inside the live web app!
6. Click **Deploy**.

Vercel will compile the Vite assets and assign your live production URL:
`https://smart-stationery-inventory.vercel.app`

---

## Step 3: Connecting Vercel Frontend to Backend

Because Vercel hosts frontend static web apps, it needs an HTTPS endpoint to communicate with your Java 21 REST backend.

### Option A: Live Tunnel (Local Backend + MySQL)
Keep your local Java backend and MySQL running, and open an HTTPS tunnel:

```powershell
# Using Pinggy (Zero installation required)
ssh -p 443 -R0:localhost:8080 a.pinggy.io
```
Copy the generated `https://xxxx.free.pinggy.net` URL.

### In-App API Switcher:
1. Open your live Vercel URL.
2. Click the **ðŸ”Œ API Server** button (visible on the Login screen and top Navbar).
3. Paste your tunnel URL and click **Test Connection** $\rightarrow$ **Save & Connect**.
4. The system will connect and load live data from your MySQL database!
