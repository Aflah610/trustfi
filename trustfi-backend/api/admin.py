from django.contrib import admin
from .models import VerificationRequest


@admin.register(VerificationRequest)
class VerificationRequestAdmin(admin.ModelAdmin):
    list_display = ("wallet", "status", "trust_score", "requested_at")
    list_filter = ("status",)
    search_fields = ("wallet",)
