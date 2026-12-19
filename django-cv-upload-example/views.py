from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from .serializers import CandidateCVSerializer

class CVUploadView(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        serializer = CandidateCVSerializer(data=request.data)
        if serializer.is_valid():
            cv = serializer.save()
            return Response({
                "success": True,
                "id": cv.id,
                "message": "CV uploaded successfully."
            }, status=status.HTTP_201_CREATED)

        return Response({
            "success": False,
            "error": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
