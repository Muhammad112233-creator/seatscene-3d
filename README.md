# SeatScene — Immersive 3D Ticket Booking Platform

**Experience Your Seat Before You Book.**

![SeatScene — cinema auditorium and aircraft cabin](public/images/hero-cinematic.jpg)

SeatScene is a complete, production-quality **frontend-only** ticket booking demo with two
fully interactive 3D environments:

- **Cinema booking** — a modern auditorium with stepped rows, screen glow, premium /
  VIP / recliner / couple / accessible seating
- **Flight booking** — realistic single-aisle and wide-body cabins with business,
  premium economy and economy sections

Every seat is an individual, raycast-selectable 3D object. The app includes a logo reveal,
English/Urdu (full RTL), light/dark themes, demo tickets and boarding passes with
QR-style codes, printable/downloadable PDFs, local booking history and an accessible 2D
list view.

> **Important:** this is a demonstration. All movies, flights, prices and seat availability
> are simulated locally in your browser. No backend, payment or real inventory is involved.

---

## Table of contents

1. [Tech stack](#1-tech-stack)
2. [Features](#2-features)
3. [Project structure](#3-project-structure)
4. [Running locally (Windows, step by step)](#4-running-locally-windows-step-by-step)
5. [Production build](#5-production-build)
6. [Deploying to GitHub Pages (beginner guide)](#6-deploying-to-github-pages-beginner-guide)
7. [Updating the website after changes](#7-updating-the-website-after-changes)
8. [Editing the demo data](#8-editing-the-demo-data)
9. [Troubleshooting](#9-troubleshooting)
10. [Accessibility and performance](#10-accessibility-and-performance)
11. [Limitations](#11-limitations)
12. [Assets](#12-assets)
13. [License](#13-license)

---

## 1. Tech stack

| Layer     | Technology                                           |
| --------- | ---------------------------------------------------- |
| Framework | React 18 + TypeScript                                |
| Build     | Vite 5                                               |
| 3D        | Three.js, React Three Fiber, Drei                    |
| Animation | GSAP (logo reveal, camera easing)                    |
| Icons     | Lucide React                                         |
| PDF       | jsPDF                                                |
| Styling   | Custom design-system CSS (light + dark themes)       |
| Routing   | React Router (HashRouter — works on any static host) |
| Storage   | localStorage (bookings, selections, preferences)     |

## 2. Features

- ~1.6 s animated logo reveal, then immediate app load (3D pages are lazy-loaded)
- Two independent 3D modules: cinema auditorium and aircraft cabin
- Camera presets (full / front / middle / rear / screen / selected, and for flights:
  full cabin / business / premium economy / economy / window / aisle / front / rear / selected)
- Cinematic scroll mode in the cinema (the wheel flies the camera), toggleable
- Hover tooltips, seat details panel, legend, filters, price calculation, max-ticket rules
- Occupied / reserved / unavailable seats cannot be selected
- Demo booking confirmation with reference and QR-style ticket / boarding pass
- Print (browser print CSS) and download as PDF
- My Bookings with view / print / download / cancel
- English and Urdu with true RTL and Nastaliq typography
- Light and dark themes, persisted
- Accessible 2D seat list fallback (also used automatically when WebGL is unavailable)
- Responsive: desktop panels, tablet collapse, mobile bottom sheets
- Keyboard: `R` reset view, `1`-`6` (cinema) / `1`-`9` (flight) camera presets, `Esc` closes dialogs

## 3. Project structure

```
seatscene-3d/
├── public/
│   └── images/                 # hero art + movie posters
├── src/
│   ├── components/
│   │   ├── booking/            # summaries, tickets, flight cards
│   │   ├── common/             # logo, reveal, modal, toasts, progress, QR
│   │   ├── navigation/         # header / footer
│   │   └── seat-selection/     # accessible 2D seat list
│   ├── contexts/               # settings, bookings, toasts
│   ├── data/                   # ALL demo data lives here (JSON)
│   ├── i18n/                   # en.ts / ur.ts dictionaries
│   ├── pages/                  # Home, Cinema, Flights, My Bookings, Help, Settings
│   ├── scenes/
│   │   ├── cinema/             # environment, seats, camera, geometry
│   │   ├── aircraft/           # cabin, seats, camera, geometry
│   │   └── shared/             # geometry/material helpers
│   ├── services/               # seat generation, bookings, QR, PDF
│   ├── styles/global.css       # design system + themes + print CSS
│   ├── types/                  # shared TypeScript types
│   ├── App.tsx                 # providers + routes + logo reveal
│   └── main.tsx
├── .github/workflows/deploy.yml  # one-click GitHub Pages deploy
├── index.html
├── vite.config.ts              # base: "./" so the build works on any static host
├── tsconfig.json
└── package.json
```

## 4. Running locally (Windows, step by step)

### 4.1 Install prerequisites

1. **Node.js (LTS):** download the Windows installer from <https://nodejs.org>,
   run it, keep every default option, finish. This also installs `npm`.
2. **Visual Studio Code:** download from <https://code.visualstudio.com> and install.
3. **Git:** download from <https://git-scm.com/download/win> and install with defaults.

Verify by opening **PowerShell** (Start menu, type `powershell`) and running:

```powershell
node -v
npm -v
git --version
```

Each command should print a version. If not, close PowerShell, reopen it, or restart Windows.

### 4.2 Open the project

1. Put the `seatscene-3d` folder anywhere, for example `C:\projects\seatscene-3d`.
2. Open **VS Code** -> menu **File -> Open Folder...** -> select the `seatscene-3d` folder.
3. Open **Terminal -> New Terminal** in VS Code (shortcut: Ctrl + backtick). The terminal
   opens inside the project folder.

### 4.3 Install dependencies

In the VS Code terminal type and press Enter:

```powershell
npm install
```

Wait until it finishes (a few minutes the first time).

### 4.4 Run the app in development mode

```powershell
npm run dev
```

The terminal prints `Local: http://localhost:5173/`. Ctrl+click that link (or copy it
into your browser). Keep the terminal running while you work; press `Ctrl+C` to stop.

### 4.5 Production build (optional, locally)

```powershell
npm run build
npm run preview
```

`npm run build` creates a `dist` folder (the static website). `npm run preview` serves it.

## 5. Production build

```powershell
npm run build
```

- Type-checks the whole project (`tsc`) and then bundles with Vite.
- Output: `dist/`. Upload only this folder to any static host if you are not using
  GitHub Pages.
- `vite.config.ts` sets `base: "./"`, so **relative asset paths** are used and the build
  works from any sub-path (project pages site, custom domain, subfolder) without changes.

## 6. Deploying to GitHub Pages (beginner guide)

### Method A — automatic deployment with GitHub Actions (recommended)

The repository already contains `.github/workflows/deploy.yml`, so GitHub builds and
publishes the site automatically on every push.

**Step 1 — create a GitHub repository**

1. Sign in at <https://github.com>, click the **+** icon (top right) -> **New repository**.
2. Repository name: `seatscene-3d` (or anything you like).
3. Keep it **Public** (free accounts can only publish public pages).
4. Do **not** tick "Add a README" (your project already has files).
5. Click **Create repository**.

**Step 2 — upload your project**

The project folder already contains a git repository with its first commit, so you only
need to connect it to GitHub and push. Run these two lines one at a time in the VS Code
terminal:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/seatscene-3d.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username. When Git asks for credentials, enter
your username and a **Personal Access Token** (GitHub -> Settings -> Developer settings ->
Personal access tokens -> generate a token with `repo` permission) instead of a password.

<details>
<summary>If you copied the files into a new folder without the <code>.git</code> history</summary>

Run this full sequence instead:

```powershell
git init
git add .
git commit -m "SeatScene 3D booking platform"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/seatscene-3d.git
git push -u origin main
```
</details>

**Step 3 — enable GitHub Pages**

1. On your repository page open **Settings -> Pages** (left sidebar).
2. Under **Build and deployment -> Source** choose **GitHub Actions**.
3. Open the **Actions** tab: the workflow runs on the first push.
4. When it finishes (green check), return to **Settings -> Pages**: it shows your live
   address, for example `https://YOUR-USERNAME.github.io/seatscene-3d/`

**Step 4 — share**

Open that address — it is your public website. Send the link to anyone.

### Method B — manual folder publish

1. Repository **Settings -> Pages**.
2. **Source**: "Deploy from a branch".
3. Branch `main`, folder `/ (root)` or `/docs` -> **Save**.
   For this route you must commit the *built* site: run `npm run build`, copy the
   contents of `dist/` into a `docs/` folder in the repo, commit and push, then select
   `/docs` above. (Method A is easier because GitHub Actions builds for you.)

### Why hash URLs? (refresh behaviour)

The app uses URLs like `https://.../seatscene-3d/#/cinema`. Refreshing any page works
out of the box on GitHub Pages because the server always receives the same `index.html`,
so there are no 404 errors and no server configuration is needed.

### Custom domain (optional)

**Settings -> Pages -> Custom domain** -> type your domain -> follow the DNS records
GitHub shows. `base: "./"` keeps assets working there too.

## 7. Updating the website after changes

1. Open the project in VS Code and edit code or data.
2. Test locally with `npm run dev`.
3. Then run:

```powershell
git add .
git commit -m "Describe your change"
git push
```

4. GitHub Actions rebuilds and republishes automatically (about a minute). Refresh the site.

## 8. Editing the demo data

All demo content is plain JSON in `src/data/` — no component changes needed:

| File            | Contains                                                    |
| --------------- | ----------------------------------------------------------- |
| `movies.json`   | titles (EN + UR), genre, duration, rating, poster path      |
| `cinemas.json`  | cinemas, halls, rows, seat blocks, zones, prices, showtimes |
| `flights.json`  | airports, airlines, flights, times, fares per cabin         |
| `aircraft.json` | cabin classes, rows, abreast (for example `3-3`), pitch     |

Seat availability is generated deterministically from the show/flight id — change the
`occupancy` value in `cinemas.json` to make shows busier or emptier.

## 9. Troubleshooting

| Problem | Fix |
| --- | --- |
| `npm : command not found` | Reinstall Node.js LTS and restart VS Code / PowerShell. |
| `EADDRINUSE: port ... in use` | Another dev server is running: press `Ctrl+C` in its terminal, or run `npm run dev -- --port 5179`. |
| `Cannot find module ...` after switching branches | Delete `node_modules` and `package-lock.json`, run `npm install` again. |
| Blank page in browser | Press F12 -> Console tab and read the red error, then `npm install` and reload. |
| 404 after refreshing a deployed site | SeatScene uses hash routing, so refresh should always work. If you see 404 you are opening `dist/index.html` straight from disk — serve the folder with a web server instead (`npm run preview` or GitHub Pages). |
| 3D scene shows the fallback message | The browser/GPU has no WebGL. Click **List view** — the full booking flow still works. |
| Site feels slow on an old laptop | Settings -> Performance -> Render quality -> **Low** (disables shadows, limits resolution). |
| Urdu font looks wrong | If Google Fonts is unreachable the app falls back to system Nastaliq fonts; functionality is unaffected. |
| `git push` asks for credentials | Create a Personal Access Token on GitHub and use it as the password. |
| Pages site not updating | Actions tab -> latest run -> read the error, fix, push again (or push an empty commit to re-run). |
| PDF download blocked | Allow multiple downloads for the site when the browser asks. |

## 10. Accessibility and performance

- Every 3D scene has an equivalent **List view** with the same filters and selection state.
- Keyboard navigation, visible focus rings, aria labels, polite live-region toasts.
- Urdu is full RTL with Nastaliq typography; English is LTR.
- Adaptive quality (auto / high / low): pixel ratio, shadows and effects scale per device.
- Lazy-loaded 3D chunks, shared seat geometries and materials, instanced windows and
  wall panels, scene graphs disposed on unmount.

## 11. Limitations (honest list)

- **No backend:** bookings, availability and prices are local simulations stored in
  `localStorage`. Clearing site data removes them.
- The QR-style visual is decorative (a deterministic pattern), not a scannable code.
- Round trips store the return date on the boarding pass; interactive seat selection
  covers the outbound flight.
- 3D geometry is procedurally modelled (no external model downloads), so the app works
  fully offline after the first load.

## 12. Assets

- Movie titles and airlines are fictional.
- Images in `public/images/` were generated for this project.
- Dependencies keep their own licenses (MIT / ISC / Apache-2.0 etc.).

## 13. License

Released under the [MIT License](LICENSE) — free to use, modify and share.

---

**SeatScene** — a front-end demonstration of immersive 3D seat selection.
