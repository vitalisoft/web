# Карта сайта агентства

Актуально на 6 декабря 2026 года. В основном сайте 11 основных и 18 вложенных страниц. Адреса вложенных страниц рабочие; состав услуг и цены определяет [ТЗ](superpowers/specs/2026-11-17-agency-site-design.md), поисковые задачи находятся в [карте семантики](seo-semantics-belarus.md).

```text
Сайт агентства
/
├── Главная — /
├── Услуги — /services/
│   ├── Разработка сайтов — /services/web-development/
│   │   ├── Лендинг (от 960 BYN) — /services/web-development/landing-page/
│   │   ├── Сайт до 10 страниц (от 1 680 BYN) — /services/web-development/site-up-to-10/
│   │   └── Сайт на 11–20 страниц (от 2 400 BYN) — /services/web-development/site-11-20/
│   ├── SEO-продвижение — /services/seo/
│   │   ├── SEO-аудит (480 BYN) — /services/seo/audit/
│   │   ├── Ежемесячное SEO (800 BYN/мес.) — /services/seo/monthly/
│   │   └── SEO + GEO (1 200 BYN/мес.) — /services/seo/seo-geo/
│   ├── Карты (одна услуга за 320 BYN) — /services/maps/
│   │   ├── Яндекс Карты и Бизнес — /services/maps/yandex/
│   │   ├── Карты Google и профиль компании — /services/maps/google/
│   │   └── 2ГИС — /services/maps/2gis/
│   ├── Видимость в ИИ-поиске — /services/ai-search/
│   │   └── GEO-аудит (480 BYN) — /services/ai-search/audit/
│   ├── Автоматизация бизнеса: внедрение Битрикс24 — /services/automation/
│   └── Контекстная реклама — /services/context-ads/
│       ├── Яндекс Директ — /services/context-ads/yandex-direct/
│       │   ├── Поиск (цена по задаче) — /services/context-ads/yandex-direct/search/
│       │   ├── Рекламная сеть Яндекса (цена по задаче) — /services/context-ads/yandex-direct/rsya/
│       │   └── Мастер кампаний (320 BYN) — /services/context-ads/yandex-direct/campaign-master/
│       ├── Реклама в Google — /services/context-ads/google-ads/
│       │   ├── Поиск (цена по задаче) — /services/context-ads/google-ads/search/
│       │   └── Контекстно-медийная сеть (цена по задаче) — /services/context-ads/google-ads/display/
│       └── Ведение рекламы (240 BYN/мес.) — /services/context-ads/management/
├── Блог — /blog/
│   └── Подготовленные статьи — /blog/<slug>/
├── Об агентстве — /about/
├── Контакты — /contacts/
├── Политика обработки данных — URL ещё не закреплён
├── Согласие на обработку данных — URL ещё не закреплён
├── Страница благодарности — URL ещё не закреплён
└── Страница 404 — ответ на несуществующий адрес

Готовые демонстрационные решения — условные примеры, не отдельные услуги
├── Автосервис — /solutions/avtoservis/
├── Клининг — /solutions/klining/
├── Стоматология — /solutions/stomatologiya/
├── Оконная компания — /solutions/okna/
├── Кухни на заказ — /solutions/kuhni/
└── Ремонт квартир — /solutions/remont-kvartir/

На будущее, вне шести действующих услуг
└── Разработка чат-ботов для Telegram — отдельная страница и URL не утверждены
```

Шесть обзорных страниц услуг, главная и обзорная страница блога уже собраны в черновике `site/`; вложенные страницы услуг ещё не собраны. Ссылка на блог есть в меню и футере. Статьи блога получают отдельные URL после подготовки; число статей пока не определено. Страница SEO + GEO расположена в разделе SEO; из раздела ИИ-поиска на неё ведёт ссылка. Все три страницы карт описывают одну услугу за 320 BYN на подходящих конкретному бизнесу площадках. Адреса политики, согласия и благодарности ещё не выбраны. Демонстрационные страницы имеют `noindex`; страница 404 отвечает на запрос к несуществующему адресу.
