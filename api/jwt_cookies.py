from django.conf import settings

REFRESH_COOKIE_NAME = "refreshToken"
REFRESH_COOKIE_PATH = "/auth/refresh"


def refresh_cookie_kwargs(*, max_age_seconds: int | None) -> dict:
    secure = not settings.DEBUG
    return {
        "key": REFRESH_COOKIE_NAME,
        "path": REFRESH_COOKIE_PATH,
        "httponly": True,
        "secure": secure,
        "samesite": "Lax",
        "max_age": max_age_seconds,
    }


def set_refresh_cookie(response, refresh_token: str) -> None:
    from rest_framework_simplejwt.settings import api_settings

    max_age = int(api_settings.REFRESH_TOKEN_LIFETIME.total_seconds())
    kwargs = refresh_cookie_kwargs(max_age_seconds=max_age)
    response.set_cookie(value=refresh_token, **kwargs)


def clear_refresh_cookie(response) -> None:
    kwargs = refresh_cookie_kwargs(max_age_seconds=0)
    response.delete_cookie(**kwargs)
