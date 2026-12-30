# RitmoDuo — Seguimiento de Bienestar para 2 Personas

Aplicación web para que **2 personas** definan objetivos, programen rutinas semanales con alertas automáticas y registren su avance diario (ejercicio, alimentación, peso y hábitos) en un espacio compartido con código de sesión.

## Stack

- **Frontend:** Next.js 15 (App Router) + React + TypeScript + Tailwind CSS
- **Backend:** Python + FastAPI + SQLAlchemy 2.0 + PyMySQL (con soporte TLS/SSL)
- **Base de datos:** MySQL 8.4 (Docker en local) o **TiDB Cloud Serverless** (producción gratis)

---

## Despliegue en Vercel + TiDB Cloud (\$0/mes)

Importa este **mismo repositorio** en Vercel en 2 proyectos separados (toma ~2 minutos):

### 1. Proyecto Backend en Vercel
- **Root Directory:** `backend`
- **Environment Variables:**
  - `DB_HOST` = tu host de TiDB Cloud (`gateway01.us-east-1.prod.aws.tidbcloud.com`)
  - `DB_PORT` = `4000`
  - `DB_USERNAME` = tu usuario de TiDB Cloud
  - `DB_PASSWORD` = tu contraseña de TiDB Cloud
  - `DB_DATABASE` = `test`
- Despliega y copia la URL resultante (ej. `https://ritmoduo-api.vercel.app`).
- Verifica en `https://TU-BACKEND.vercel.app/api/v1/health`.

### 2. Proyecto Frontend en Vercel
- **Root Directory:** `frontend`
- **Environment Variables:**
  - `NEXT_PUBLIC_API_URL` = `https://TU-BACKEND.vercel.app` (sin barra al final)
- Despliega y abre tu URL de Vercel.

---

## Inicio local con Docker

```bash
docker compose up -d --build
```

- **App Web:** `http://localhost:3000`
- **API Docs (Swagger):** `http://localhost:8000/docs`
- **MySQL local:** `localhost:3307`
