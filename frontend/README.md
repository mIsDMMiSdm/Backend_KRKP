# Фронтенд «Портал медицинских записей»

Стек: **React + TypeScript + Vite** (как на компонентной диаграмме: «Веб-сайт (React+TS)»).

## Требования

- [Node.js](https://nodejs.org/) LTS (чтобы были `node` и `npm` в PATH)

## Запуск вместе с бэкендом

1. Поднимите API (по умолчанию `http://127.0.0.1:8000`), например:

```bash
cd backend
python manage.py runserver 0.0.0.0:8000
```

2. В отдельном терминале:

```bash
cd frontend
npm install
npm run dev
```

Откройте адрес, который покажет Vite (обычно `http://localhost:5173`).

Прокси настроен в `vite.config.ts`: запросы к `/auth`, `/users`, `/appointments`, `/medical-records`, `/admins`, `/internal` уходят на Django — **refresh-cookie** работает без ручной настройки CORS.

## Сборка

```bash
npm run build
npm run preview
```

## Переменные окружения (опционально)

`VITE_API_BASE` — если нужен не прокси, а абсолютный URL API (по умолчанию пусто = относительные пути).
