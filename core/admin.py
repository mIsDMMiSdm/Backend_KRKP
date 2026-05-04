from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import Appointment, DoctorProfile, DoctorService, MedicalEntry, MedicalRecordFile, User


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    ordering = ("email",)
    list_display = ("email", "role", "name", "surname", "is_staff", "is_active")
    search_fields = ("email", "name", "surname", "patronymic")

    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Персональные данные", {"fields": ("name", "surname", "patronymic", "phone_number", "sex", "room_number")}),
        ("Роль и доступ", {"fields": ("role", "is_staff", "is_superuser", "is_active", "groups", "user_permissions")}),
        ("Важные даты", {"fields": ("last_login", "date_joined")}),
    )

    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("email", "password1", "password2", "role", "name", "surname"),
            },
        ),
    )

    filter_horizontal = ("groups", "user_permissions")

    readonly_fields = ("last_login", "date_joined")


@admin.register(DoctorProfile)
class DoctorProfileAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "specialty")
    search_fields = ("user__email", "specialty")


@admin.register(DoctorService)
class DoctorServiceAdmin(admin.ModelAdmin):
    list_display = ("id", "doctor", "name", "price")


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ("id", "patient", "doctor", "starts_at", "status", "service")
    list_filter = ("status",)


@admin.register(MedicalEntry)
class MedicalEntryAdmin(admin.ModelAdmin):
    list_display = ("id", "patient", "doctor", "type", "created_at")


@admin.register(MedicalRecordFile)
class MedicalRecordFileAdmin(admin.ModelAdmin):
    list_display = ("id", "patient", "uploaded_by", "name", "created_at")
