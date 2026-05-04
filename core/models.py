import uuid

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils import timezone


class UserRole(models.TextChoices):
    PATIENT = "patient", "Patient"
    DOCTOR = "doctor", "Doctor"
    ADMIN = "admin", "Admin"


class Sex(models.TextChoices):
    MALE = "male", "Male"
    FEMALE = "female", "Female"
    OTHER = "other", "Other"


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError("Email must be set")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", UserRole.ADMIN)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self._create_user(email, password, **extra_fields)


class User(AbstractUser):
    username = models.CharField(max_length=150, unique=True)
    email = models.EmailField(unique=True)

    first_name = None
    last_name = None

    name = models.CharField(max_length=150)
    surname = models.CharField(max_length=150)
    patronymic = models.CharField(max_length=150, blank=True, default="")

    phone_number = models.CharField(max_length=32, blank=True, default="")
    sex = models.CharField(max_length=16, choices=Sex.choices, blank=True, default="")

    role = models.CharField(max_length=16, choices=UserRole.choices, default=UserRole.PATIENT)

    room_number = models.CharField(max_length=32, blank=True, default="")

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []

    objects = UserManager()

    def save(self, *args, **kwargs):
        if not self.username:
            self.username = self.email
        super().save(*args, **kwargs)


class DoctorProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="doctor_profile")

    specialty = models.CharField(max_length=255)
    work_expirence = models.CharField(max_length=255, blank=True, default="")
    description = models.TextField(blank=True, default="")
    photo = models.URLField(blank=True, default="")


class DoctorService(models.Model):
    id = models.BigAutoField(primary_key=True)
    doctor = models.ForeignKey(DoctorProfile, on_delete=models.CASCADE, related_name="services")
    name = models.CharField(max_length=255)
    price = models.DecimalField(max_digits=10, decimal_places=2)


class AppointmentStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    CONFIRMED = "confirmed", "Confirmed"
    CANCELED = "canceled", "Canceled"
    IN_PROGRESS = "in_progress", "In progress"
    COMPLETED = "completed", "Completed"


class Appointment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name="patient_appointments")
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name="doctor_appointments")

    starts_at = models.DateTimeField()
    service = models.CharField(max_length=255, blank=True, default="")

    status = models.CharField(
        max_length=32, choices=AppointmentStatus.choices, default=AppointmentStatus.PENDING
    )

    created_at = models.DateTimeField(default=timezone.now)


class MedicalEntry(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name="medical_entries")
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name="authored_medical_entries")

    type = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    recomendations = models.TextField(blank=True, default="")
    conclusion = models.TextField(blank=True, default="")

    appointment = models.OneToOneField(
        Appointment,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="medical_entry",
    )

    created_at = models.DateTimeField(default=timezone.now)


class MedicalRecordFile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name="medical_files")
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="uploaded_medical_files")

    name = models.CharField(max_length=255, blank=True, default="")
    file = models.FileField(upload_to="medical/%Y/%m/%d/")

    medical_entry = models.ForeignKey(
        MedicalEntry,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="files",
    )

    created_at = models.DateTimeField(default=timezone.now)
