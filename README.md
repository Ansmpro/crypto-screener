# Crypto Screener MVP

Минимальная версия криптовалютного скринера, вдохновленная ScalpStation.

## Технологии

- **Next.js 15** - React фреймворк с App Router
- **TypeScript** - типобезопасность
- **TailwindCSS** - современный CSS
- **Binance WebSocket API** - real-time данные

## Возможности MVP

### Скринер (Главная страница)
✅ Сетка из 9 топ криптовалют (BTC, ETH, BNB, SOL, XRP, ADA, DOGE, DOT, MATIC)
✅ Real-time обновление цен через WebSocket
✅ Отображение изменения цены за 24 часа (%)
✅ Показ объема торгов за 24 часа
✅ Адаптивный дизайн (мобильные, планшеты, десктоп)

### Спот рынок
✅ Полная таблица всех USDT пар на Binance Spot
✅ Real-time обновление через WebSocket
✅ Поиск по символу монеты
✅ Сортировка по: символу, цене, изменению, максимуму, минимуму, объему
✅ Отображение: цена, изменение 24ч, максимум/минимум 24ч, объем 24ч

### Фьючерсный рынок
✅ Полная таблица всех фьючерсных пар на Binance Futures
✅ Real-time обновление через WebSocket
✅ Поиск по символу
✅ Сортировка по всем метрикам
✅ Отображение: цена, изменение 24ч, максимум/минимум 24ч, объем 24ч

### Общее
✅ Индикатор подключения к Binance
✅ Отдельные страницы для каждого раздела (роутинг Next.js)
✅ Навигация между разделами: / → /spot → /futures
✅ Цветовая индикация роста/падения цены
✅ Настройка отображаемых колонок (можно скрывать/показывать)
✅ Сохранение настроек в localStorage

## Запуск проекта

```bash
# Установка зависимостей
npm install

# Запуск dev сервера
npm run dev

# Открыть в браузере
# http://localhost:3014
```

## Структура проекта

```
crypto-screener/
├── app/
│   ├── page.tsx                    # Главная страница (Скринер) - /
│   ├── spot/
│   │   └── page.tsx                # Страница Спот рынка - /spot
│   └── futures/
│       └── page.tsx                # Страница Фьючерсов - /futures
├── components/
│   ├── Layout.tsx                  # Общий layout с навигацией
│   ├── TickerCard.tsx              # Карточка криптовалюты (для скринера)
│   ├── MarketTable.tsx             # Таблица для Спот/Фьючерс
│   └── ColumnSettings.tsx          # Настройка колонок таблицы
├── hooks/
│   ├── useBinanceWebSocket.ts      # WebSocket для скринера
│   ├── useSpotMarket.ts            # WebSocket для спот рынка
│   └── useFuturesMarket.ts         # WebSocket для фьючерсов
├── types/
│   ├── crypto.ts                   # TypeScript типы для скринера
│   ├── market.ts                   # TypeScript типы для рынков
│   └── columns.ts                  # TypeScript типы для колонок
└── package.json
```

## Что дальше?

Следующие этапы развития MVP:

1. **Добавить графики** - интеграция TradingView Lightweight Charts
2. **Сортировка** - по волатильности, объему, изменению цены
3. **Фильтры** - выбор таймфреймов (5м, 1ч, 24ч)
4. **Детальная страница** - клик на монету → подробная информация
5. **Индикаторы** - Bollinger Bands, уровни поддержки/сопротивления
6. **Стакан ордеров** - отображение buy/sell orders
7. **Настройки** - выбор количества карточек (9/16/25)

## API

Используется публичный Binance API (не требует регистрации):

### REST API:
- **Spot:** `https://api.binance.com/api/v3/ticker/24hr` - получение всех спот тикеров
- **Futures:** `https://fapi.binance.com/fapi/v1/ticker/24hr` - получение всех фьючерсных тикеров

### WebSocket API:
- **Spot Screener:** `wss://stream.binance.com:9443/stream` - индивидуальные стримы для топ монет
- **Spot Market:** `wss://stream.binance.com:9443/ws/!ticker@arr` - все спот тикеры
- **Futures Market:** `wss://fstream.binance.com/ws/!ticker@arr` - все фьючерсные тикеры

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
