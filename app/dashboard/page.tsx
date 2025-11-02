'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import ChartCard from '@/components/ChartCard';
import DashboardControls from '@/components/DashboardControls';

interface TickerData {
  symbol: string;
  price: number;
  priceChange: number;
  priceChangePercent: number;
  volume: number;
  high: number;
  low: number;
}

// Расширенный список монет
const ALL_SYMBOLS = [
  'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT',
  'ADAUSDT', 'DOGEUSDT', 'MATICUSDT', 'DOTUSDT', 'LTCUSDT',
  'LINKUSDT', 'AVAXUSDT', 'UNIUSDT', 'ATOMUSDT', 'NEARUSDT',
  'ARBUSDT', 'OPUSDT', 'APTUSDT', 'SUIUSDT', 'INJUSDT',
  'FTMUSDT', 'STXUSDT', 'ICPUSDT', 'VETUSDT', 'FILUSDT'
];

export default function DashboardPage() {
  const [tickers, setTickers] = useState<TickerData[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  // Настройки
  const [sortField, setSortField] = useState('priceChangePercent');
  const [interval, setInterval] = useState('1m');
  const [gridSize, setGridSize] = useState(9);

  useEffect(() => {
    // Подключение к WebSocket Binance для получения данных тикеров
    const streams = ALL_SYMBOLS.map(s => `${s.toLowerCase()}@ticker`).join('/');
    const ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`);

    ws.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
      setIsLoading(false);
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      const data = message.data;

      if (data) {
        const tickerData: TickerData = {
          symbol: data.s,
          price: parseFloat(data.c),
          priceChange: parseFloat(data.p),
          priceChangePercent: parseFloat(data.P),
          volume: parseFloat(data.v),
          high: parseFloat(data.h),
          low: parseFloat(data.l),
        };

        setTickers(prev => {
          const index = prev.findIndex(t => t.symbol === tickerData.symbol);
          if (index >= 0) {
            const newTickers = [...prev];
            newTickers[index] = tickerData;
            return newTickers;
          }
          return [...prev, tickerData];
        });

        setLastUpdate(new Date());
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsConnected(false);
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    };

    return () => {
      ws.close();
    };
  }, []);

  // Сортировка тикеров
  const sortedTickers = [...tickers].sort((a, b) => {
    switch (sortField) {
      case 'priceChangePercent':
        return Math.abs(b.priceChangePercent) - Math.abs(a.priceChangePercent);
      case 'volume':
        return b.volume - a.volume;
      case 'priceRange5m':
      case 'priceRange1h':
        // Для ренжа сортируем по % изменения как approximation
        return Math.abs(b.priceChangePercent) - Math.abs(a.priceChangePercent);
      default:
        return 0;
    }
  });

  // Получаем нужное количество монет
  const displayedTickers = sortedTickers.slice(0, gridSize);

  // Определяем количество колонок в зависимости от размера сетки
  const gridCols = gridSize === 9 ? 'lg:grid-cols-3' : gridSize === 16 ? 'lg:grid-cols-4' : 'lg:grid-cols-5';

  return (
    <Layout isConnected={isConnected}>
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white mb-2">
            Market Dashboard
          </h2>
          <p className="text-sm text-slate-400">
            Real-time market overview с графиками (интервал {interval})
          </p>
        </div>

        {/* Controls */}
        <DashboardControls
          sortField={sortField}
          onSortChange={setSortField}
          interval={interval}
          onIntervalChange={setInterval}
          gridSize={gridSize}
          onGridSizeChange={setGridSize}
        />

        {isLoading ? (
          <div className={`grid grid-cols-1 md:grid-cols-2 ${gridCols} gap-4`}>
            {Array.from({ length: gridSize }).map((_, i) => (
              <div
                key={i}
                className="bg-slate-800 rounded-lg p-4 border border-slate-700 animate-pulse"
                style={{ height: '280px' }}
              >
                <div className="h-6 bg-slate-700 rounded w-24 mb-3" />
                <div className="h-8 bg-slate-700 rounded w-32 mb-2" />
                <div className="h-40 bg-slate-700 rounded w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className={`grid grid-cols-1 md:grid-cols-2 ${gridCols} gap-4`}>
            {displayedTickers.map((ticker) => (
              <ChartCard
                key={ticker.symbol}
                symbol={ticker.symbol}
                ticker={ticker}
              />
            ))}
          </div>
        )}

        {/* Info Section */}
        <div className="mt-8 text-center text-slate-500 text-sm">
          <p>
            Данные обновляются в реальном времени с Binance через WebSocket
          </p>
          {lastUpdate && (
            <p className="mt-2 text-xs text-slate-600">
              Последнее обновление: {lastUpdate.toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                fractionalSecondDigits: 3
              })}
            </p>
          )}
        </div>
      </div>
    </Layout>
  );
}
