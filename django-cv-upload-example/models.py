from django.db import models

class CandidateCV(models.Model):
    file = models.FileField(upload_to="candidate_cvs/%Y/%m/")
    original_filename = models.CharField(max_length=255)
    uploaded_at = models.DateTimeField(auto_now_add=True)
