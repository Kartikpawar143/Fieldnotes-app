@echo off
setlocal
set DATABASE_URL=postgresql://postgres:Fieldnotes1290@db.ojtyvbbipbuilwcrniiw.supabase.co:5432/postgres
set SUPABASE_URL=https://ojtyvbbipbuilwcrniiw.supabase.co
set SUPABASE_JWT_AUDIENCE=authenticated
set CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://3.108.234.203:3000
cd /d "C:\Users\Administrator\Desktop\Fieldnotes-app\backend"
"C:\Users\Administrator\Desktop\Fieldnotes-app\backend\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000 > "C:\Users\Administrator\Desktop\Fieldnotes-app\backend\backend.out.log" 2> "C:\Users\Administrator\Desktop\Fieldnotes-app\backend\backend.err.log"
