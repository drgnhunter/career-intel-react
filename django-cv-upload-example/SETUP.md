# Django CV upload endpoint example

This example implements the endpoint expected by the React page:
`POST /api/cv/upload/` with multipart form field `cv`.

1. Put `models.py`, `serializers.py`, and `views.py` into `apps/candidates/`.
2. Add `apps.candidates` (or its AppConfig path) to `INSTALLED_APPS`.
3. Add to `apps/candidates/urls.py`.
4. Include this in `config/urls.py`:

   `path("api/cv/", include("apps.candidates.urls")),`

5. Configure local media storage in `settings.py`:

   ```
   MEDIA_URL = "/media/"
   MEDIA_ROOT = BASE_DIR / "media"
   ```

6. Run:

   ```
   python manage.py makemigrations candidates
   python manage.py migrate
   ```

For local development, Django's development server can serve media files. Add to `config/urls.py`:

   ```
   from django.conf import settings
   from django.conf.urls.static import static

   urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
   ```

Security before real users / production:
- Add authentication and ownership checks; this example is intentionally unauthenticated for local integration testing.
- Store uploads in private storage, not a public media URL.
- Add malware scanning, file signature validation, retention/deletion controls and access auditing.
- Do not send CVs to the AI agent until the user has explicitly requested CV analysis.
- Consider extracting text asynchronously and deleting temporary copies according to a retention policy.
