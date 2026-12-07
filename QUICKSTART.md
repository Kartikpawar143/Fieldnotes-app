# Fieldnotes — Quick Start

Run the FastAPI backend and React/Vite frontend on **Linux** or **Windows**.

## Prerequisites (both OS)

| Tool | Version |
|------|---------|
| Node.js | 20+ (includes npm) |
| Python | 3.10+ |

Open **two terminals** from the repository root — one for the backend, one for the frontend.

---

## Linux (bash)

```bash
# Terminal 1 — Backend (FastAPI on 0.0.0.0:8000)
./run-backend.sh

# Terminal 2 — Frontend (Vite on 0.0.0.0:3000)
./run-frontend.sh
```

The scripts create a Python venv, install dependencies, and start uvicorn/vite automatically.

---

## Windows

### Option 1: Git Bash / WSL (recommended — same as Linux)
```bash
./run-backend.sh
./run-frontend.sh
```

### Option 2: PowerShell / CMD (native Windows)

**Terminal 1 — Backend** (uses `start-backend.bat`, which sets env vars and launches uvicorn):
```powershell
backend\start-backend.bat
```

**Terminal 2 — Frontend:**
```powershell
cd frontend
npm run dev -- --host 0.0.0.0 --port 3000
```

---

## Verify

| Service | Local URL |
|---------|-----------|
| Frontend | http://localhost:3000 |
| Backend health | http://127.0.0.1:8000/api/health |
| API docs | http://127.0.0.1:8000/docs |

Both scripts bind to `0.0.0.0`, so the apps listen on all network interfaces.

---

## Access from the AWS public IP (optional)

If you want to reach the app from outside the instance (e.g. `http://3.108.234.203:3000`):

1. **AWS EC2 Security Group** — add inbound TCP rules for ports **3000** and **8000** (source `0.0.0.0/0` or your IP).
2. **Windows Firewall** (on this instance only) — allow inbound TCP 3000 and 8000:
   ```powershell
   New-NetFirewallRule -DisplayName "Fieldnotes Frontend" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
   New-NetFirewallRule -DisplayName "Fieldnotes Backend" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow
   ```

> **Security note:** This HTTP-on-EC2 setup is for development/testing only. Passwords and tokens travel over plain HTTP. For production, terminate TLS at a reverse proxy and update Supabase Site URL/redirect URLs plus `CORS_ORIGINS` to HTTPS origins.

Once you add the Security Group rules, open **`http://3.108.234.203:3000`** in your browser. The API docs will be at `http://3.108.234.203:8000/docs`.

The services will keep running until the instance reboots or the processes are stopped. To restart the backend later, use `backend/start-backend.bat`.
