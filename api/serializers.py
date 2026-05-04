from datetime import date, datetime, time, timedelta
from typing import Any
from uuid import UUID

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from core.models import (
    Appointment,
    AppointmentStatus,
    DoctorProfile,
    DoctorService,
    MedicalEntry,
    MedicalRecordFile,
    User,
    UserRole,
)


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField()
    surname = serializers.CharField()
    patronymic = serializers.CharField(required=False, allow_blank=True, default="")
    email = serializers.EmailField()
    phone_number = serializers.CharField(required=False, allow_blank=True, default="")
    sex = serializers.ChoiceField(choices=["male", "female", "other"], required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)

    def validate_email(self, value: str) -> str:
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("User with this email already exists.")
        return value

    def create(self, validated_data: dict[str, Any]) -> User:
        password = validated_data.pop("password")
        user = User(
            email=validated_data["email"],
            username=validated_data["email"],
            name=validated_data["name"],
            surname=validated_data["surname"],
            patronymic=validated_data.get("patronymic", ""),
            phone_number=validated_data.get("phone_number", ""),
            sex=validated_data.get("sex", ""),
            role=UserRole.PATIENT,
        )
        user.set_password(password)
        user.save()
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class TokenResponseSerializer(serializers.Serializer):
    accessToken = serializers.CharField()


class PatientProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("name", "surname", "patronymic", "email", "phone_number", "sex")


class DoctorProfileSerializer(PatientProfileSerializer):
    speciality = serializers.CharField(source="doctor_profile.specialty", read_only=True)
    doctor_id = serializers.UUIDField(source="doctor_profile.id", read_only=True)

    class Meta(PatientProfileSerializer.Meta):
        fields = PatientProfileSerializer.Meta.fields + ("speciality", "doctor_id")


class UpdateProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("name", "surname", "patronymic", "phone_number", "sex")


class DoctorSearchItemSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="doctor_profile.id", read_only=True)
    work_expirence = serializers.CharField(source="doctor_profile.work_expirence", read_only=True)
    photo = serializers.URLField(source="doctor_profile.photo", read_only=True)

    class Meta:
        model = User
        fields = ("name", "surname", "patronymic", "work_expirence", "photo", "uuid")


class DoctorServiceSerializer(serializers.ModelSerializer):
    available_slots = serializers.SerializerMethodField()

    class Meta:
        model = DoctorService
        fields = ("id", "name", "price", "available_slots")

    def get_available_slots(self, obj: DoctorService) -> list[str]:
        day: date | None = self.context.get("calendar_day")
        doctor_user: User | None = self.context.get("doctor_user")
        if not day or not doctor_user:
            return []

        start_local = timezone.make_aware(datetime.combine(day, time(hour=9, minute=0)))
        end_local = timezone.make_aware(datetime.combine(day, time(hour=17, minute=0)))

        step = timedelta(minutes=30)
        busy = set(
            Appointment.objects.filter(
                doctor=doctor_user,
                starts_at__date=day,
                status__in=[
                    AppointmentStatus.PENDING,
                    AppointmentStatus.CONFIRMED,
                    AppointmentStatus.IN_PROGRESS,
                ],
            ).values_list("starts_at", flat=True)
        )

        slots: list[str] = []
        cursor = start_local
        while cursor + step <= end_local:
            if cursor not in busy:
                slots.append(cursor.isoformat())
            cursor += step
        return slots


class DoctorDetailsResponseSerializer(serializers.Serializer):
    doctor = serializers.DictField()
    services = DoctorServiceSerializer(many=True)


class AvailableSlotsResponseSerializer(serializers.Serializer):
    available_slots = serializers.ListField(child=serializers.CharField())


class AppointmentCreateSerializer(serializers.Serializer):
    date = serializers.DateTimeField()
    doctor_id = serializers.UUIDField()

    def validate_doctor_id(self, value: UUID) -> UUID:
        if not DoctorProfile.objects.filter(id=value).exists():
            raise serializers.ValidationError("Doctor not found.")
        return value


class UserBasicInfoSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("name", "surname", "patronymic", "room_number")


class DoctorAppointmentItemSerializer(serializers.Serializer):
    user = UserBasicInfoSerializer()
    date = serializers.DateTimeField(source="starts_at")
    service = serializers.CharField()


class MedicalRecordSummarySerializer(serializers.Serializer):
    doctor = serializers.DictField()
    medical_entry = serializers.DictField()


class MedicalRecordDetailSerializer(serializers.Serializer):
    doctor = serializers.DictField()
    medical_entry = serializers.DictField()
    attached_files = serializers.ListField(child=serializers.DictField())


class MedicalRecordCreateSerializer(serializers.Serializer):
    type = serializers.CharField()
    description = serializers.CharField(required=False, allow_blank=True, default="")
    recomendations = serializers.CharField(required=False, allow_blank=True, default="")
    doctor_id = serializers.UUIDField()
    patient_id = serializers.UUIDField()
    attached_files = serializers.ListField(
        child=serializers.DictField(), required=False, default=list
    )

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        if not DoctorProfile.objects.filter(id=attrs["doctor_id"]).exists():
            raise serializers.ValidationError({"doctor_id": "Doctor not found."})
        if not User.objects.filter(id=attrs["patient_id"], role=UserRole.PATIENT).exists():
            raise serializers.ValidationError({"patient_id": "Patient not found."})
        return attrs

    @transaction.atomic
    def create(self, validated_data: dict[str, Any]) -> MedicalEntry:
        request_user: User = self.context["request"].user
        doctor_profile = DoctorProfile.objects.select_related("user").get(id=validated_data["doctor_id"])
        doctor_user = doctor_profile.user

        if doctor_user.id != request_user.id and request_user.role != UserRole.ADMIN:
            raise serializers.ValidationError({"doctor_id": "Forbidden."})

        patient = User.objects.get(id=validated_data["patient_id"])

        entry = MedicalEntry.objects.create(
            patient=patient,
            doctor=doctor_user,
            type=validated_data["type"],
            description=validated_data.get("description", ""),
            recomendations=validated_data.get("recomendations", ""),
        )

        for item in validated_data.get("attached_files") or []:
            file_id = item.get("file_id")
            name = item.get("name") or ""
            if not file_id:
                continue
            mf = MedicalRecordFile.objects.select_for_update().get(id=file_id)
            if mf.patient_id != patient.id:
                raise serializers.ValidationError({"attached_files": "Invalid file_id for patient."})
            mf.medical_entry = entry
            if name:
                mf.name = name
            mf.save(update_fields=["medical_entry", "name"])

        return entry


class AdminDoctorCreateSerializer(serializers.Serializer):
    name = serializers.CharField()
    surname = serializers.CharField()
    patronymic = serializers.CharField(required=False, allow_blank=True, default="")
    email = serializers.EmailField()
    phone_number = serializers.CharField(required=False, allow_blank=True, default="")
    sex = serializers.CharField(required=False, allow_blank=True, default="")
    password = serializers.CharField(write_only=True)
    speciality = serializers.CharField()
    work_expirence = serializers.CharField(required=False, allow_blank=True, default="")
    description = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_email(self, value: str) -> str:
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("User with this email already exists.")
        return value

    @transaction.atomic
    def create(self, validated_data: dict[str, Any]) -> User:
        email = validated_data["email"]
        user = User(
            email=email,
            username=email,
            name=validated_data["name"],
            surname=validated_data["surname"],
            patronymic=validated_data.get("patronymic", ""),
            phone_number=validated_data.get("phone_number", ""),
            sex=validated_data.get("sex", ""),
            role=UserRole.DOCTOR,
        )
        user.set_password(validated_data["password"])
        user.save()

        DoctorProfile.objects.create(
            user=user,
            specialty=validated_data["speciality"],
            work_expirence=validated_data.get("work_expirence", ""),
            description=validated_data.get("description", ""),
        )
        return user


class FileUploadResponseSerializer(serializers.Serializer):
    file_id = serializers.UUIDField()


class FileDownloadUrlSerializer(serializers.Serializer):
    url = serializers.CharField()
