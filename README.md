# CareerIntel AI React frontend

A Vite + React dashboard starter for the existing Django endpoint.

## Run locally

1. Open a terminal in this folder.
2. Install dependencies:
   `npm install`
3. Start Vite:
   `npm run dev`
4. Open `http://localhost:5173`.

Keep Django running separately:
`python manage.py runserver`

The frontend sends chat requests to:
`http://127.0.0.1:8000/api/agent/chat/`

## Django CORS configuration

Because Vite and Django run on different ports, add `http://localhost:5173` to your Django CORS allowlist.

In `config/settings.py`:

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
```

Ensure `corsheaders` is installed and `corsheaders.middleware.CorsMiddleware` appears near the top of `MIDDLEWARE`, before `CommonMiddleware`.

## Important notes

- The chat UI uses the existing `/api/agent/chat/` endpoint.
- The job cards shown are clearly marked as example records from earlier testing, not live search results.
- The dashboard metrics are placeholders until job data and analytics endpoints are implemented.
- The frontend currently sends `message` only. Persistent conversation support requires updating the Django endpoint to accept and reuse `conversation_id`.
- If your Django server uses a different host or port, update `API_URL` in `src/App.jsx`.


## CV upload

The CV Matching page accepts PDF and DOCX files up to 10 MB and posts multipart form data to `POST /api/cv/upload/` using the field `cv`. Example Django endpoint files are included in `django-cv-upload-example/`. Follow its `SETUP.md` before expecting uploads to succeed. The upload UI does not yet parse or analyse the CV; that is a subsequent feature.
