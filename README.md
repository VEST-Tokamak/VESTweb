# VESTweb — Tokamak Data Explorer

A web dashboard for exploring VEST and ITER tokamak experimental data (IMAS IDS format) stored in an HDF REST Server (HSDS). Built with Vite + React + TypeScript and the [`@h5web/app`](https://github.com/silx-kit/h5web) library.

---

## Prerequisites

- **Node.js** ≥ 18 — [nodejs.org](https://nodejs.org/)
- **npm** ≥ 9 (bundled with Node.js)
- **Network access** to the VEST HSDS server at `http://147.46.36.244:5101`

---

## Installation

```bash
# 1. Clone the repository (or unzip the project folder)
git clone <repo-url>
cd VESTweb

# 2. Install dependencies
npm install
```

---

## Configuration

All connection settings are in **`.env`** in the project root:

```env
VITE_HSDS_URL=/hsds          # Dev proxy path — do not change for local dev
VITE_HSDS_USERNAME=reader
VITE_HSDS_PASSWORD=test
VITE_HSDS_BASE_DIR=/public
```

The Vite dev server proxies every `/hsds/*` request to `http://147.46.36.244:5101/*`
(configured in `vite.config.ts`), so the browser never makes a cross-origin request
and CORS is not an issue as long as the machine running `npm run dev` can reach the server.

For deployments where the HSDS endpoint is different, override the dev proxy target
at runtime with a non-client env var:

```bash
HSDS_PROXY_TARGET=http://127.0.0.1:5101 npm run dev
```

> **Network requirement:** The machine running the dev server must be on the VEST internal
> network (or connected via VPN) to reach `147.46.36.244:5101`.

---

## Running (Development)

```bash
npm run dev
```

Open **http://localhost:5173** in a browser on the same machine.

### What you should see

| Area | Description |
|------|-------------|
| **Left sidebar** | Green "Connected" dot + list of shot files from `/public/` |
| **Main area** | Placeholder until a shot is selected |
| **After selecting a shot** | Full H5Web explorer: IMAS IDS tree on the left, visualization panel on the right |

---

## Production Build

```bash
npm run build      # outputs to dist/
npm run preview    # serve the built output locally
```

For a production deployment where the browser directly reaches the HSDS server,
set `VITE_HSDS_URL` to the full server URL before building:

```bash
VITE_HSDS_URL=http://147.46.36.244:5101 npm run build
```

> Note: This will expose credentials in the browser bundle. For public-facing deployments,
> set up a backend proxy with proper authentication instead.

## Linux Server Deployment

If the Linux server already runs HSDS and you want to access VESTweb from another PC
on the same network, use one of these two patterns.

### Option 1. Quick internal test with Vite dev server

Run VESTweb on the Linux server and bind to all interfaces:

```bash
cd /path/to/VESTweb
npm install
HSDS_PROXY_TARGET=http://127.0.0.1:5101 npm run dev -- --host 0.0.0.0 --port 5173
```

Then open this from another machine:

```text
http://<linux-server-ip>:5173
```

Requirements:

- The other machine must be able to reach the Linux server over the network.
- Port `5173` must be allowed by the server firewall/security group.
- HSDS must be reachable from the Linux server itself at `127.0.0.1:5101`
  (or replace `HSDS_PROXY_TARGET` with the real HSDS URL).

### Option 2. Recommended service deployment with Nginx

Build the frontend once, serve the static `dist/` files with Nginx, and proxy
`/hsds/*` to the local HSDS service. This avoids browser-side CORS issues and
lets remote clients access both the UI and HSDS through the same origin.

1. Build on the Linux server:

```bash
cd /path/to/VESTweb
npm install
VITE_HSDS_URL=/hsds VITE_HSDS_USERNAME= VITE_HSDS_PASSWORD= npm run build
```

2. Copy the built files:

```bash
sudo mkdir -p /var/www/vestweb
sudo rsync -av dist/ /var/www/vestweb/dist/
```

3. Install the sample Nginx config:

```bash
sudo cp deploy/nginx.vestweb.conf.example /etc/nginx/conf.d/vestweb.conf
sudo nginx -t
sudo systemctl reload nginx
```

4. Open the site from another machine:

```text
http://<linux-server-ip>/
```

Notes:

- The sample config is in `deploy/nginx.vestweb.conf.example`.
- Update `proxy_pass` if HSDS is not on `127.0.0.1:5101`.
- For HTTPS, terminate TLS in Nginx and keep `VITE_HSDS_URL=/hsds`.
- With `VITE_HSDS_USERNAME=` and `VITE_HSDS_PASSWORD=` blank, users enter credentials
  at login time and they stay in browser session storage instead of being baked into the bundle.

---

## Project Structure

```
VESTweb/
├── .env                    HSDS connection settings
├── vite.config.ts          Vite config + /hsds dev proxy
├── src/
│   ├── config.ts           Reads HSDS constants from import.meta.env
│   ├── main.tsx            React entrypoint
│   ├── types/index.ts      TypeScript types for HSDS API responses
│   ├── App.tsx             App shell + login gate + selected file state
│   ├── contexts/
│   │   ├── HsdsContext.tsx Stores session HSDS config and logout
│   │   └── SourcesContext.tsx  Stores named HSDS sources in localStorage
│   ├── hooks/
│   │   └── useBookmarks.ts Per-user bookmark persistence
│   ├── lib/
│   │   ├── effectiveHsdsConfig.ts Resolves the active connection settings
│   │   └── hsds.ts         Typed HSDS REST client helpers
│   └── components/
│       ├── LoginPage.tsx   Verifies credentials and saves session config
│       ├── Sidebar.tsx     Fetches files, shows bookmarks, opens source manager
│       ├── SourceManager.tsx  Adds/removes alternative HSDS sources
│       └── Viewer.tsx      HsdsProvider + H5Web <App> wrapper
└── ...config files
```

### Runtime Flow

1. `HsdsContext` restores the session config from `sessionStorage` or falls back to `.env`.
2. `App.tsx` blocks on login until a session config exists.
3. `App.tsx` resolves one effective HSDS config for the current session:
   - the default login config, or
   - the currently selected named source from `SourcesContext`
4. `Sidebar.tsx` uses that effective config to validate the connection and list domains.
5. `Viewer.tsx` uses the same effective config to open the selected file in H5Web.

This keeps the file list and viewer pointed at the same HSDS target.

### Source and bookmark persistence

- The login config is stored in `sessionStorage`.
- Named source metadata is stored in `localStorage`, but named source passwords stay in `sessionStorage`.
- If a saved source has no password in the current browser session, the source manager asks for it again before activating that source.
- Bookmarks are scoped to the active HSDS target (`url + username + root folder`), so different sources keep separate bookmark lists.

---

## Troubleshooting

### Sidebar shows "Disconnected / Error: Server returned 5xx"
The machine running `npm run dev` cannot reach the HSDS server.
- Confirm you are on the VEST internal network or VPN.
- Test with: `curl -u reader:test http://147.46.36.244:5101/about`
- A successful response looks like: `{"state": "READY", ...}`

### Sidebar shows files but H5Web viewer is blank / shows errors
- The selected file path might be incorrect. Check the browser console for the exact
  HSDS API error.
- Some shot files may be stored under a different directory. Edit `VITE_HSDS_BASE_DIR`
  in `.env` (e.g., `/public` → `/reader`).

### Port already in use
```bash
npm run dev -- --port 5174
```

### Remote browser cannot open the Linux server
- Confirm the app listens on `0.0.0.0`, not only `localhost`.
- Check the server firewall (for example `ufw allow 5173/tcp` or `ufw allow 80/tcp`).
- Confirm the server IP with `ip addr` or `hostname -I`.

---

## HSDS Server Details

| Setting | Value |
|---------|-------|
| Endpoint | `http://147.46.36.244:5101` |
| Public username | `reader` |
| Public password | `test` |
| Public data directory | `/public/` |

For Python-based data access (loading/saving ODS objects), see `ods.py` and
`database_initialization_and_load.ipynb` in this repository.
