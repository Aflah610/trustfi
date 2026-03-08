from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.utils import timezone
from .models import VerificationRequest
from .serializers import VerificationRequestSerializer
import random

# 1️⃣ Request Verification
@api_view(["POST"])
def request_verification(request):
    wallet = request.POST.get("wallet")

    if not wallet:
        return Response({"error": "wallet required"}, status=400)

    document = request.FILES.get("document")

    vr, created = VerificationRequest.objects.get_or_create(wallet=wallet)
    vr.document = document
    vr.status = "pending"
    vr.save()

    return Response({"message": "Request submitted", "request_id": vr.id})


# 2️⃣ Lookup
@api_view(["GET"])
def lookup(request):
    wallet = request.GET.get("wallet")

    try:
        vr = VerificationRequest.objects.get(wallet=wallet)
    except VerificationRequest.DoesNotExist:
        return Response({"status": "Not found"})

    return Response({
        "status": vr.status,
        "verified_date": vr.verified_date,
        "trust_score": vr.trust_score,
    })


# 3️⃣ Renew Passport
@api_view(["POST"])
def renew(request):
    wallet = request.data.get("wallet")

    try:
        vr = VerificationRequest.objects.get(wallet=wallet)
    except VerificationRequest.DoesNotExist:
        return Response({"error": "not found"}, status=404)

    # Update expiry date
    today = timezone.now().date()
    new_expiry = today.replace(year=today.year + 1)

    vr.expiry_date = new_expiry
    vr.save()

    return Response({
        "wallet": wallet,
        "token_id": vr.token_id,
        "verified": vr.verified_date,
        "expiry": vr.expiry_date,
        "trust_score": vr.trust_score,
    })

