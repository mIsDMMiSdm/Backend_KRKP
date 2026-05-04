from django.urls import path

from . import views

urlpatterns = [
    path("auth/register", views.RegisterView.as_view()),
    path("auth/login", views.LoginView.as_view()),
    path("auth/refresh", views.RefreshView.as_view()),
    path("auth/refresh/logout", views.LogoutView.as_view()),
    path("users/profile/patient", views.PatientProfileView.as_view()),
    path("users/profile/doctor", views.DoctorSelfProfileView.as_view()),
    path("users/profile", views.UpdateProfileView.as_view()),
    path("users/doctors/search", views.DoctorSearchView.as_view()),
    path("users/doctors/<uuid:doctor_id>/details", views.DoctorDetailsView.as_view()),
    path("users/doctors/<uuid:doctor_id>/calendar", views.DoctorCalendarView.as_view()),
    path("appointments", views.AppointmentCreateView.as_view()),
    path("appointments/<uuid:appointment_id>/confirm", views.AppointmentConfirmView.as_view()),
    path("appointments/<uuid:appointment_id>/cancel", views.AppointmentCancelView.as_view()),
    path("appointments/<uuid:appointment_id>/start", views.AppointmentStartView.as_view()),
    path("appointments/<uuid:appointment_id>/end", views.AppointmentEndView.as_view()),
    path("appointments/doctor", views.DoctorAppointmentsView.as_view()),
    path("medical-records", views.MedicalRecordsView.as_view()),
    path("medical-records/<uuid:record_id>", views.MedicalRecordDetailView.as_view()),
    path("medical-records/files", views.MedicalRecordFileUploadView.as_view()),
    path("medical-records/files/<uuid:file_id>", views.MedicalRecordFileDownloadInfoView.as_view()),
    path("admins/doctor", views.AdminDoctorCreateView.as_view()),
    path("admins/doctor/<uuid:doctor_id>", views.AdminDoctorDeleteView.as_view()),
    path("internal/medical-files/<uuid:file_id>/download", views.MedicalRecordFileDownloadView.as_view()),
]
