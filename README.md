# 🌱 AgriGuard Demo

> عرض تفاعلي لجهاز **AgriGuard Node v1.0** — عقدة استشعار لاسلكية للزراعة الذكية، مع لوحة تحكم حية تحاكي قراءات المستشعرات، وعرض تفكيكي ثلاثي الأبعاد للجهاز.

Interactive demo of the **AgriGuard Node** — a wireless soil-monitoring IoT device for smart agriculture. Includes a simulated live dashboard (sensor readings, alerts, charts) and a 3D exploded-view viewer built with Three.js.

## ✨ Features

- 📊 **Live Dashboard** — simulated real-time readings (soil moisture, EC/salinity, temperature, humidity, battery, solar voltage)
- 🚨 **Alert system** — automatic drought/flood/salinity/heat alerts with severity levels
- 📈 **Recharts** visualisations — 24-hour history, per-node bar charts
- 🎛️ **6 field nodes** with different crops (tomatoes, wheat, citrus, grapes, potatoes, mango)
- 🧊 **3D Exploded View** — drag to rotate, scroll to zoom, slider to disassemble
- 🔍 **PCB Zoom Mode** — click the board to zoom in and inspect 8 individual electronic components (ESP32, sensors, charging IC, antenna, LED …)
- 🖱️ **Hover highlight** both in sidebar and in 3D
- 🇸🇦 Full Arabic RTL UI (Cairo font)
- ⚡ Vite + React + Tailwind v4, zero backend required

## 🚀 Quick start

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build → dist/
npm run preview   # preview the production build locally
```

## 🚢 Deployment to Vercel

### Option A — GitHub + Vercel web dashboard (recommended, easiest)

1. **Create a GitHub repository** (public or private):
   ```bash
   git init
   git add .
   git commit -m "feat: initial AgriGuard demo"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/agriguard-demo.git
   git push -u origin main
   ```

2. Go to [vercel.com/new](https://vercel.com/new) and sign in / sign up (you can use GitHub OAuth in one click).

3. Click **"Import Git Repository"** and select the `agriguard-demo` repo.

4. Vercel **auto-detects Vite** and fills in:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

   *(These are also hard-coded in `vercel.json` as a safety net.)*

5. Click **Deploy**. After ~30 s you will get a public URL like:
   ```
   https://agriguard-demo.vercel.app
   ```

6. (Optional) Add a custom domain in **Settings → Domains** in the Vercel dashboard.

### Option B — Vercel CLI (no GitHub needed)

```bash
# Install Vercel CLI (once)
npm i -g vercel

# From the project root:
vercel           # first time — answers questions:
                 # ? Set up and deploy?  →  Y
                 # ? Which scope?       →  pick your account
                 # ? Link to existing?  →  N
                 # ? Project name?      →  agriguard-demo
                 # ? Directory?         →  ./ (just press Enter)

# Production deploy:
vercel --prod
```

After deploy, you will get a public `*.vercel.app` URL.

## 📁 Project structure

```
agriguard-demo/
├── index.html                      # HTML shell (lang=ar, dir=rtl, Cairo font)
├── vercel.json                     # Vercel framework + SPA rewrite config
├── vite.config.ts
├── src/
│   ├── App.tsx                     # Tab navigation (Dashboard ⇆ 3D)
│   ├── main.tsx                    # React root
│   ├── index.css                   # Tailwind + global RTL styles + animations
│   ├── vite-env.d.ts               # Vite + JSX module type shims
│   └── components/
│       ├── agriguard-dashboard.jsx     # 📊 Live dashboard (recharts + lucide)
│       └── agriguard-3d-teardown.jsx   # 🧊 Three.js exploded view
└── package.json
```

## 🧩 Tech stack

| Purpose    | Library          |
|------------|------------------|
| Framework  | React 19 + Vite  |
| Styling    | Tailwind CSS v4  |
| 3D engine  | three.js         |
| Charts     | recharts         |
| Icons      | lucide-react     |
| Fonts      | Google Fonts (Cairo for Arabic) |

## 📝 Notes for the judges

- All sensor data is **simulated client-side** (no backend) — the loop in `agriguard-dashboard.jsx` uses random-walk walkers with diurnal cycles to produce realistic readings.
- The app is a pure static SPA; no API keys or environment variables are needed.
- Output bundle is a single `index.html` (via `vite-plugin-singlefile`) with all assets inlined, which works perfectly on Vercel / any static host.
- To view the 3D PCB in detail: on the *"العرض التفكيكي 3D"* tab, drag the slider to "فك كامل", then click on the dark-green circuit board to zoom in to board mode. Click individual chips to highlight them.

---

Made for the AgriGuard smart-agriculture hackathon demo. 🌿
# AgriGuard-Node
