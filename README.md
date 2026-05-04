# Medical System API (Django + DRF + JWT + PostgreSQL)

Бэкенд под контракт OpenAPI проекта (файл `openapi.yaml` может лежать отдельно — при необходимости скопируйте его сюда для справки).

## Локальный запуск (SQLite по умолчанию)

```bash
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

Админка: `http://localhost:8000/admin/`

## Тесты

```bash
pytest -q
```

## Docker Compose (PostgreSQL)

```bash
docker compose up --build
```

Сервис: `http://localhost:8000`.

Переменные окружения — см. `.env.example`.

## Аутентификация

- Access JWT в JSON: поле `accessToken`.
- Refresh JWT: HttpOnly cookie `refreshToken`, `Path=/auth/refresh`.
- Обновление: `POST /auth/refresh`.

## Скачивание файлов

`GET /medical-records/files/{file_id}` возвращает JSON с `url`; скачивание: `GET /internal/medical-files/{file_id}/download` с заголовком `Authorization: Bearer ...`.
