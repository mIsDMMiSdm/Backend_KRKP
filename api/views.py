from __future__ import annotations

from datetime import datetime
from uuid import UUID

from django.conf import settings
from django.db.models import Q
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from core.models import (
    Appointment,
    AppointmentStatus,
    DoctorProfile,
    MedicalEntry,
    MedicalRecordFile,
    User,
    UserRole,
)

from .jwt_cookies import REFRESH_COOKIE_NAME, clear_refresh_cookie, set_refresh_cookie
from .permissions import IsAdmin, IsDoctor, IsPatient
from .serializers import (
    AdminDoctorCreateSerializer,
    AppointmentCreateSerializer,
    AvailableSlotsResponseSerializer,
    DoctorServiceSerializer,
    DoctorSearchItemSerializer,
    DoctorProfileSerializer,
    FileDownloadUrlSerializer,
    FileUploadResponseSerializer,
    LoginSerializer,
    MedicalRecordCreateSerializer,
    MedicalRecordDetailSerializer,
    PatientProfileSerializer,
    RegisterSerializer,
    TokenResponseSerializer,
    UpdateProfileSerializer,
)


def _access_payload(access_token: str) -> dict:
    return TokenResponseSerializer({"accessToken": access_token}).data


def _doctor_public_id(user: User) -> str | None:
    try:
        return str(user.doctor_profile.id)
    except DoctorProfile.DoesNotExist:
        return None


def _issue_tokens(user: User) -> tuple[str, str]:
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        access, refresh = _issue_tokens(user)
        resp = Response(_access_payload(access), status=status.HTTP_200_OK)
        set_refresh_cookie(resp, refresh)
        return resp


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = LoginSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"]
        password = ser.validated_data["password"]
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response({"detail": "Invalid credentials."}, status=status.HTTP_400_BAD_REQUEST)
        if not user.is_active or not user.check_password(password):
            return Response({"detail": "Invalid credentials."}, status=status.HTTP_400_BAD_REQUEST)

        access, refresh = _issue_tokens(user)
        resp = Response(_access_payload(access), status=status.HTTP_200_OK)
        set_refresh_cookie(resp, refresh)
        return resp


class RefreshView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        token = request.COOKIES.get(REFRESH_COOKIE_NAME)
        if not token:
            return Response({"detail": "Missing refresh token."}, status=status.HTTP_403_FORBIDDEN)
        try:
            old = RefreshToken(token)
            user_id = old.get("user_id")
            user = User.objects.get(id=user_id)
            old.blacklist()
        except (User.DoesNotExist, TokenError, InvalidToken):
            return Response({"detail": "Invalid refresh token."}, status=status.HTTP_403_FORBIDDEN)

        access, refresh = _issue_tokens(user)
        resp = Response(_access_payload(access), status=status.HTTP_200_OK)
        set_refresh_cookie(resp, refresh)
        return resp


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        token = request.COOKIES.get(REFRESH_COOKIE_NAME)
        if token:
            try:
                RefreshToken(token).blacklist()
            except (TokenError, InvalidToken):
                pass

        resp = Response(status=status.HTTP_204_NO_CONTENT)
        clear_refresh_cookie(resp)
        return resp


class PatientProfileView(APIView):
    permission_classes = [IsAuthenticated, IsPatient]

    def get(self, request):
        return Response(PatientProfileSerializer(request.user).data)


class DoctorSelfProfileView(APIView):
    permission_classes = [IsAuthenticated, IsDoctor]

    def get(self, request):
        return Response(DoctorProfileSerializer(request.user).data)


class UpdateProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request):
        ser = UpdateProfileSerializer(request.user, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(PatientProfileSerializer(request.user).data)


class DoctorSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = (
            User.objects.filter(role=UserRole.DOCTOR, doctor_profile__isnull=False)
            .select_related("doctor_profile")
            .order_by("surname", "name")
        )

        params = (request.query_params.get("params") or "").strip().lower()
        if params:
            qs = qs.filter(
                Q(doctor_profile__specialty__icontains=params)
                | Q(doctor_profile__description__icontains=params)
                | Q(doctor_profile__work_expirence__icontains=params)
                | Q(name__icontains=params)
                | Q(surname__icontains=params)
                | Q(patronymic__icontains=params)
            )

        return Response({"doctors": DoctorSearchItemSerializer(qs, many=True).data})


class DoctorDetailsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, doctor_id: UUID):
        profile = get_object_or_404(DoctorProfile.objects.select_related("user"), id=doctor_id)
        u = profile.user
        doctor_payload = {
            "name": u.name,
            "surname": u.surname,
            "patronymic": u.patronymic,
            "specialty": profile.specialty,
            "work_expirence": profile.work_expirence,
            "description": profile.description,
            "photo": profile.photo or "",
        }
        services = profile.services.all().order_by("id")
        day = timezone.localdate()
        return Response(
            {
                "doctor": doctor_payload,
                "services": [
                    DoctorServiceSerializer(
                        s, context={"calendar_day": day, "doctor_user": profile.user}
                    ).data
                    for s in services
                ],
            }
        )


class DoctorCalendarView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, doctor_id: UUID):
        profile = get_object_or_404(DoctorProfile.objects.select_related("user"), id=doctor_id)
        day_raw = request.query_params.get("date")
        if not day_raw:
            return Response({"detail": "date is required."}, status=status.HTTP_400_BAD_REQUEST)
        day = parse_date(day_raw)
        if not day:
            return Response({"detail": "date must be YYYY-MM-DD."}, status=status.HTTP_400_BAD_REQUEST)

        service_filter = (request.query_params.get("service") or "").strip()
        services_qs = profile.services.all().order_by("id")
        if service_filter:
            services_qs = services_qs.filter(name__iexact=service_filter)

        slots: list[str] = []
        for svc in services_qs:
            slots.extend(
                DoctorServiceSerializer(
                    svc,
                    context={"calendar_day": day, "doctor_user": profile.user},
                ).data["available_slots"]
            )

        # de-dupe while preserving order
        seen: set[str] = set()
        uniq: list[str] = []
        for s in slots:
            if s not in seen:
                seen.add(s)
                uniq.append(s)

        return Response(AvailableSlotsResponseSerializer({"available_slots": uniq}).data)


class AppointmentCreateView(APIView):
    permission_classes = [IsAuthenticated, IsPatient]

    def post(self, request):
        ser = AppointmentCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        doctor_profile = DoctorProfile.objects.select_related("user").get(id=ser.validated_data["doctor_id"])
        starts_at: datetime = ser.validated_data["date"]
        if timezone.is_naive(starts_at):
            starts_at = timezone.make_aware(starts_at)

        appt = Appointment.objects.create(
            patient=request.user,
            doctor=doctor_profile.user,
            starts_at=starts_at,
            status=AppointmentStatus.PENDING,
        )
        return Response({"id": str(appt.id)}, status=status.HTTP_201_CREATED)


def _get_appointment_for_user(user: User, appointment_id: UUID) -> Appointment:
    appt = get_object_or_404(Appointment, id=appointment_id)
    if user.role == UserRole.ADMIN or user.is_superuser:
        return appt
    if user.role == UserRole.PATIENT and appt.patient_id == user.id:
        return appt
    if user.role == UserRole.DOCTOR and appt.doctor_id == user.id:
        return appt
    raise Http404()


class AppointmentConfirmView(APIView):
    permission_classes = [IsAuthenticated, IsDoctor]

    def post(self, request, appointment_id: UUID):
        appt = get_object_or_404(Appointment, id=appointment_id, doctor=request.user)
        if appt.status == AppointmentStatus.CANCELED:
            return Response({"detail": "Canceled appointment cannot be confirmed."}, status=status.HTTP_400_BAD_REQUEST)
        appt.status = AppointmentStatus.CONFIRMED
        appt.save(update_fields=["status"])
        return Response({"status": appt.status})


class AppointmentCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, appointment_id: UUID):
        appt = _get_appointment_for_user(request.user, appointment_id)
        if appt.status in (AppointmentStatus.CANCELED, AppointmentStatus.COMPLETED):
            return Response({"detail": "Invalid state."}, status=status.HTTP_400_BAD_REQUEST)
        appt.status = AppointmentStatus.CANCELED
        appt.save(update_fields=["status"])
        return Response({"status": appt.status})


class AppointmentStartView(APIView):
    permission_classes = [IsAuthenticated, IsDoctor]

    def post(self, request, appointment_id: UUID):
        appt = get_object_or_404(Appointment, id=appointment_id, doctor=request.user)
        if appt.status not in (AppointmentStatus.CONFIRMED, AppointmentStatus.PENDING):
            return Response({"detail": "Appointment cannot be started."}, status=status.HTTP_400_BAD_REQUEST)
        appt.status = AppointmentStatus.IN_PROGRESS
        appt.save(update_fields=["status"])
        return Response({"status": appt.status})


class AppointmentEndView(APIView):
    permission_classes = [IsAuthenticated, IsDoctor]

    def post(self, request, appointment_id: UUID):
        appt = get_object_or_404(Appointment, id=appointment_id, doctor=request.user)
        if appt.status != AppointmentStatus.IN_PROGRESS:
            return Response({"detail": "Appointment is not in progress."}, status=status.HTTP_400_BAD_REQUEST)

        appt.status = AppointmentStatus.COMPLETED
        appt.save(update_fields=["status"])

        entry, _created = MedicalEntry.objects.get_or_create(
            appointment=appt,
            defaults={
                "patient": appt.patient,
                "doctor": appt.doctor,
                "type": "visit",
                "description": "",
                "recomendations": "",
                "conclusion": "Приём завершён",
            },
        )
        if not _created:
            entry.conclusion = entry.conclusion or "Приём завершён"
            entry.save(update_fields=["conclusion"])

        return Response({"status": appt.status, "medical_entry_id": str(entry.id)})


class DoctorAppointmentsView(APIView):
    permission_classes = [IsAuthenticated, IsDoctor]

    def get(self, request):
        qs = (
            Appointment.objects.filter(doctor=request.user)
            .select_related("patient")
            .order_by("-starts_at")
        )
        data = [
            {
                "appointment_id": str(a.id),
                "status": a.status,
                "user": {
                    "name": a.patient.name,
                    "surname": a.patient.surname,
                    "patronymic": a.patient.patronymic,
                    "room_number": a.patient.room_number or "",
                },
                "date": a.starts_at.isoformat(),
                "service": a.service or "",
            }
            for a in qs
        ]
        return Response({"appointments": data})


class MedicalRecordsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role == UserRole.PATIENT:
            qs = MedicalEntry.objects.filter(patient=user)
        elif user.role == UserRole.DOCTOR:
            qs = MedicalEntry.objects.filter(doctor=user)
        else:
            qs = MedicalEntry.objects.all()

        qs = qs.select_related("doctor", "patient").order_by("-created_at")
        payload = []
        for e in qs:
            d = e.doctor
            payload.append(
                {
                    "doctor": {
                        "name": d.name,
                        "surname": d.surname,
                        "patronymic": d.patronymic,
                        "uuid": _doctor_public_id(d) or "",
                    },
                    "medical_entry": {
                        "type": e.type,
                        "conclusion": e.conclusion,
                        "uuid": str(e.id),
                        "date": e.created_at.isoformat(),
                    },
                }
            )
        return Response({"medical_entries": payload})

    def post(self, request):
        if not (IsDoctor().has_permission(request, self) or IsAdmin().has_permission(request, self)):
            return Response({"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)

        ser = MedicalRecordCreateSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        entry = ser.save()
        return Response({"id": str(entry.id)}, status=status.HTTP_201_CREATED)


class MedicalRecordDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, record_id: UUID):
        entry = get_object_or_404(MedicalEntry.objects.select_related("doctor", "patient"), id=record_id)
        user = request.user
        if user.role == UserRole.PATIENT and entry.patient_id != user.id:
            raise Http404()
        if user.role == UserRole.DOCTOR and entry.doctor_id != user.id:
            raise Http404()

        doctor = entry.doctor
        files = []
        for f in entry.files.all().order_by("created_at"):
            files.append({"name": f.name or f.file.name.rsplit("/", 1)[-1], "file_id": str(f.id)})

        detail = {
            "doctor": {
                "name": doctor.name,
                "surname": doctor.surname,
                "patronymic": doctor.patronymic,
                "id": str(doctor.doctor_profile.id),
            },
            "medical_entry": {
                "type": entry.type,
                "conclusion": entry.conclusion,
                "recomendations": entry.recomendations,
                "description": entry.description,
                "id": str(entry.id),
                "date": entry.created_at.isoformat(),
            },
            "attached_files": files,
        }
        return Response(MedicalRecordDetailSerializer(detail).data)


class MedicalRecordFileUploadView(APIView):
    permission_classes = [IsAuthenticated, IsDoctor | IsAdmin]

    def post(self, request):
        patient_id = request.data.get("patient_id")
        if not patient_id:
            return Response({"detail": "patient_id is required."}, status=status.HTTP_400_BAD_REQUEST)
        patient = get_object_or_404(User, id=patient_id, role=UserRole.PATIENT)

        upload = request.FILES.get("file")
        if not upload:
            return Response({"detail": "file is required (multipart field 'file')."}, status=status.HTTP_400_BAD_REQUEST)

        mf = MedicalRecordFile.objects.create(
            patient=patient,
            uploaded_by=request.user,
            name=upload.name,
            file=upload,
        )
        return Response(FileUploadResponseSerializer({"file_id": mf.id}).data, status=status.HTTP_200_OK)


class MedicalRecordFileDownloadInfoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, file_id: UUID):
        mf = get_object_or_404(MedicalRecordFile.objects.select_related("patient", "uploaded_by"), id=file_id)
        user = request.user

        allowed = False
        if user.role == UserRole.ADMIN or user.is_superuser:
            allowed = True
        elif user.role == UserRole.PATIENT and mf.patient_id == user.id:
            allowed = True
        elif user.role == UserRole.DOCTOR and (
            mf.uploaded_by_id == user.id or MedicalEntry.objects.filter(doctor=user, patient_id=mf.patient_id).exists()
        ):
            allowed = True

        if not allowed:
            raise Http404()

        url = f"{settings.PUBLIC_BASE_URL}/internal/medical-files/{mf.id}/download"
        return Response(FileDownloadUrlSerializer({"url": url}).data, status=status.HTTP_200_OK)


class MedicalRecordFileDownloadView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, file_id: UUID):
        mf = get_object_or_404(MedicalRecordFile, id=file_id)
        user = request.user

        allowed = False
        if user.role == UserRole.ADMIN or user.is_superuser:
            allowed = True
        elif user.role == UserRole.PATIENT and mf.patient_id == user.id:
            allowed = True
        elif user.role == UserRole.DOCTOR and (
            mf.uploaded_by_id == user.id or MedicalEntry.objects.filter(doctor=user, patient_id=mf.patient_id).exists()
        ):
            allowed = True

        if not allowed:
            raise Http404()

        resp = FileResponse(mf.file.open("rb"), as_attachment=True, filename=mf.name or mf.file.name.rsplit("/", 1)[-1])
        return resp


class AdminDoctorCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):
        ser = AdminDoctorCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(status=status.HTTP_201_CREATED)


class AdminDoctorDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def delete(self, request, doctor_id: UUID):
        profile = get_object_or_404(DoctorProfile.objects.select_related("user"), id=doctor_id)
        profile.user.delete()
        return Response({"deleted": str(doctor_id)})
