from pathlib import Path
from rest_framework import serializers
from .models import CandidateCV

MAX_CV_SIZE = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".docx"}

class CandidateCVSerializer(serializers.ModelSerializer):
    cv = serializers.FileField(write_only=True, source="file")

    class Meta:
        model = CandidateCV
        fields = ["id", "cv", "original_filename", "uploaded_at"]
        read_only_fields = ["id", "original_filename", "uploaded_at"]

    def validate_cv(self, uploaded_file):
        extension = Path(uploaded_file.name).suffix.lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise serializers.ValidationError("Only PDF and DOCX files are accepted.")
        if uploaded_file.size > MAX_CV_SIZE:
            raise serializers.ValidationError("Maximum CV size is 10 MB.")
        return uploaded_file

    def create(self, validated_data):
        uploaded = validated_data["file"]
        validated_data["original_filename"] = uploaded.name
        return super().create(validated_data)
