from django.urls import path
from . import views

urlpatterns = [
    path("request-verification/", views.request_verification, name="request_verification"),
    path("lookup/", views.lookup, name="lookup"),
    path("renew/", views.renew, name="renew"),
]
