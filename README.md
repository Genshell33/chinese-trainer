<div align="center">

# 🏮 HanziLab

### Интерактивный веб-тренажёр китайского языка для ПК и телефона

[![Live Demo](https://img.shields.io/badge/Открыть_сайт-GitHub_Pages-b91c1c?style=for-the-badge&logo=github)](https://genshell33.github.io/chinese-trainer/)
[![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Mobile_Ready-0f766e?style=for-the-badge)](#)

<p align="center">
  <b>284 слова в 15 темах</b> · <b>Прописи по чертам</b> · <b>Грамматика</b> · <b>Диалоги-новеллы</b> · <b>Мини-игры</b> · <b>Облачная синхронизация</b>
</p>

</div>

---

## ✨ Возможности

| Модуль | Что внутри |
| :--- | :--- |
| 📅 **Планировщик дня** | Открывается сразу при входе в аккаунт: чек-лист задач на сегодня, прогресс-бар, быстрый переход к нужному разделу и конструктор собственных планов. |
| 🃏 **Карточки (карусель по статусам)** | Все новые слова стартуют со статусом **«Не помню»**. Можно отдельно прогонять слова по категориям (*Не помню / Сомневаюсь / Знаю / Все*), листать стрелками или свайпами на телефоне. |
| ✍️ **Анимация и прописи черт** | Построено на **Hanzi Writer**: сетка мицзыгэ, плавная анимация порядка черт, проверка рисования пальцем или мышкой, навигация стрелками `← / →` и ввод любого произвольного иероглифа. |
| 🎭 **Визуальные диалоги** | 5 иллюстрированных историй в формате визуальной новеллы (*Покупка сувениров, В аптеке, На вокзале, В парикмахерской, В библиотеке*): живое ветвление, реакции на ошибки, словарь сцены и переключение пиньиня/перевода. |
| 🧩 **Грамматика и справочник** | Три вида практических упражнений (*место слова в предложении, счётные слова, связный текст с пропусками*) + краткий справочник правил. |
| 🎮 **Мини-игры на время (45 сек)** | **Спринт** (иероглиф → перевод), **Охота за счётным словом** и **Аудирование** с сохранением личных рекордов. |
| 📚 **Словарь и озвучка** | Поиск по иероглифам, пиньиню и переводу, фильтр по темам и статусу, обычная и замедленная (`0.55x`) озвучка (`zh-CN`). |
| 📥 **Импорт через JSON** | Пополнение словаря прямо в интерфейсе сайта (вставкой или `.json` файлом) + встроенная кнопка копирования промпта для генерации новых слов через ИИ. |
| ☁️ **Аккаунты и синхронизация** | Регистрация и вход с генераторами логинов/паролей и показом пароля. Прогресс, планы, рекорды и добавленные слова синхронизируются между телефоном и ПК через **Supabase**. |

---

## 🛠️ Стек технологий

* **Frontend:** React 18, Vite, адаптивный CSS (mobile-first), PWA-манифест
* **Иероглифы:** [Hanzi Writer](https://hanziwriter.org/) (векторная анимация и проверка порядка черт)
* **Озвучка:** Web Speech API (`zh-CN`, нормальный и замедленный режимы)
* **Backend / БД:** [Supabase](https://supabase.com/) (Auth + PostgreSQL + Row Level Security) с автоматическим fallback в `localStorage`
* **Иконки:** Lucide React
* **Деплой:** GitHub Actions → GitHub Pages

---

## 🚀 Локальный запуск

```bash
git clone [https://github.com/Genshell33/chinese-trainer.git](https://github.com/Genshell33/chinese-trainer.git)
cd chinese-trainer
npm install
npm run dev
```

Приложение откроется по адресу `http://localhost:5173`.

---

## ☁️ Подключение облачной базы (Supabase)

Без переменных окружения сайт работает в локальном режиме (`localStorage`). Чтобы включить общие аккаунты и синхронизацию между устройствами:

1. Создайте бесплатный проект на [supabase.com](https://supabase.com/).
2. В разделе **Authentication → Providers → Email** отключите **Confirm email** (чтобы входить сразу по логину).
3. В **SQL Editor** выполните скрипт из файла [`supabase-schema.sql`](./supabase-schema.sql).
4. Добавьте ключи проекта (`Project URL` и `anon / publishable key`):
   * **Для локальной разработки:** создайте файл `.env` по шаблону [`.env.example`](./.env.example).
   * **Для GitHub Pages:** добавьте `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` в **Settings → Secrets and variables → Actions**.

---

## 📥 Формат JSON для добавления слов

Во вкладке **JSON** можно подгружать новые наборы слов — все они автоматически получают статус **«Не помню»** и сразу появляются в словаре, карточках и прописях:

```json
[
  {
    "hanzi": "地铁",
    "pinyin": "dìtiě",
    "translation": "метро",
    "sectionId": 8,
    "example": "我坐地铁去大学。",
    "measureWord": "",
    "emoji": "🚇"
  }
]
```

---

## 📁 Структура проекта

```text
chinese-trainer/
├── .github/workflows/deploy.yml   # Автодеплой на GitHub Pages
├── public/
│   ├── scenes/                    # Иллюстрации фонов для визуальных диалогов
│   ├── icon.svg                   # Иконка приложения
│   └── manifest.webmanifest       # PWA-манифест
├── src/
│   ├── components/                # Экраны: План, Карточки, Черты, Грамматика, Диалоги, Игры, Словарь, JSON
│   ├── data/                      # База слов, разделы, правила, упражнения и сценарии диалогов
│   ├── services/storage.js        # Авторизация и синхронизация (Supabase / localStorage)
│   └── utils/tts.js               # Озвучка и статусы запоминания
└── supabase-schema.sql            # SQL-схема таблицы пользователей и RLS-политик
```

---

<div align="center">
  Сделано для удобной ежедневной практики китайского языка · <a href="https://genshell33.github.io/chinese-trainer/">Запустить HanziLab</a>
</div>
