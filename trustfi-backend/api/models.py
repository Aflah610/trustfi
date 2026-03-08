from django.db import models


class VerificationRequest(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("verified", "Verified"),
        ("rejected", "Rejected"),
    ]

    wallet = models.CharField(max_length=200)
    document = models.FileField(upload_to="docs/", null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    trust_score = models.IntegerField(null=True, blank=True)

    # IMPORTANT — this MUST exist
    requested_at = models.DateTimeField(auto_now_add=True)

    verified_date = models.DateTimeField(null=True, blank=True)
    expiry_date = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.wallet
