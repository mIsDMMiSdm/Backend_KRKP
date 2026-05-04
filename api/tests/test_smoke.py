import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from core.models import DoctorProfile, UserRole


@pytest.mark.django_db
def test_register_login_create_appointment():
    User = get_user_model()

    doctor_user = User.objects.create_user(
        email="doctor@example.com",
        password="doctorpass",
        name="Doc",
        surname="Tor",
        role=UserRole.DOCTOR,
    )
    DoctorProfile.objects.create(
        user=doctor_user,
        specialty="Терапия",
        work_expirence="10 лет",
        description="Описание",
    )

    client = APIClient()

    resp = client.post(
        "/auth/register",
        {
            "name": "Pat",
            "surname": "Ient",
            "email": "patient@example.com",
            "password": "patientpass",
        },
        format="json",
    )
    assert resp.status_code == 200
    assert "accessToken" in resp.data

    access = resp.data["accessToken"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    from datetime import datetime, timedelta
    from django.utils import timezone

    starts_at = timezone.now() + timedelta(days=1)
    resp = client.post(
        "/appointments",
        {"date": starts_at.isoformat(), "doctor_id": str(doctor_user.doctor_profile.id)},
        format="json",
    )
    assert resp.status_code == 201
