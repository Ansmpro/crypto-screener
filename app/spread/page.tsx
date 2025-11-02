'use client';

import { useEffect, useState, useRef } from 'react';
import Layout from '@/components/Layout';
import type { IChartApi, ISeriesApi } from 'lightweight-charts';

interface TickerData {
  symbol: string;
  price: number;
  priceChange: number;
  priceChangePercent: number;
  volume: number;
  high: number;
  low: number;
}

interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

// Расширенный список монет
const ALL_SYMBOLS = [
  'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT',
  'ADAUSDT', 'DOGEUSDT', 'MATICUSDT', 'DOTUSDT', 'LTCUSDT',
  'LINKUSDT', 'AVAXUSDT', 'UNIUSDT', 'ATOMUSDT', 'NEARUSDT',
  'ARBUSDT', 'OPUSDT', 'APTUSDT', 'SUIUSDT', 'INJUSDT',
  'FTMUSDT', 'STXUSDT', 'ICPUSDT', 'VETUSDT', 'FILUSDT'
];

const COLORS = [
  '#ef4444', // red
  '#f59e0b', // amber
  '#10b981', // green
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
  '#06b6d4', // cyan
  '#a855f7', // purple
];

export default function SpreadPage() {
  const [tickers, setTickers] = useState<TickerData[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [topCoins, setTopCoins] = useState<string[]>([]);
  const [chartData, setChartData] = useState<Map<string, CandleData[]>>(new Map());
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRefs = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());

  useEffect(() => {
    // Подключение к WebSocket Binance для получения данных тикеров
    const streams = ALL_SYMBOLS.map(s => `${s.toLowerCase()}@ticker`).join('/');
    const ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`);

    ws.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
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

  // Определяем топ-5 монет один раз
  useEffect(() => {
    if (tickers.length >= 5 && topCoins.length === 0) {
      const top5 = [...tickers]
        .sort((a, b) => b.priceChangePercent - a.priceChangePercent)
        .slice(0, 5)
        .map(t => t.symbol);

      setTopCoins(top5);
    }
  }, [tickers, topCoins]);

  // Загрузка исторических данных для топ-5 монет
  useEffect(() => {
    if (topCoins.length === 0) return;

    const fetchAllKlines = async () => {
      const dataMap = new Map<string, CandleData[]>();

      for (const symbol of topCoins) {
        try {
          const response = await fetch(
            `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=5m&limit=60`
          );
          const data = await response.json();

          const formattedData: CandleData[] = data.map((candle: any[]) => ({
            time: candle[0],
            open: parseFloat(candle[1]),
            high: parseFloat(candle[2]),
            low: parseFloat(candle[3]),
            close: parseFloat(candle[4]),
          }));

          dataMap.set(symbol, formattedData);
        } catch (error) {
          console.error(`Error fetching klines for ${symbol}:`, error);
        }
      }

      setChartData(dataMap);
      setIsLoading(false);
    };

    fetchAllKlines();
  }, [topCoins]);

  // Создание графика
  useEffect(() => {
    if (!chartContainerRef.current || isLoading || chartData.size === 0) return;

    let isMounted = true;

    import('lightweight-charts').then((LightweightCharts) => {
      if (!chartContainerRef.current || !isMounted) return;

      const chart = LightweightCharts.createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: 600,
        layout: {
          background: { color: '#0f172a' },
          textColor: '#94a3b8',
        },
        watermark: {
          visible: false,
        },
        grid: {
          vertLines: { color: '#1e293b' },
          horzLines: { color: '#1e293b' },
        },
        timeScale: {
          borderColor: '#334155',
          timeVisible: true,
          secondsVisible: false,
        },
        rightPriceScale: {
          borderColor: '#334155',
          scaleMargins: {
            top: 0.1,
            bottom: 0.1,
          },
          mode: 0, // Normal mode
        },
        localization: {
          priceFormatter: (price: number) => price.toFixed(2) + '%',
        },
        crosshair: {
          vertLine: {
            color: '#475569',
            width: 1,
            style: 2,
          },
          horzLine: {
            color: '#475569',
            width: 1,
            style: 2,
          },
        },
      });

      chartRef.current = chart;

      // Добавляем линейные серии для каждой монеты
      topCoins.forEach((symbol, index) => {
        const color = COLORS[index % COLORS.length];

        const series = chart.addSeries(LightweightCharts.LineSeries, {
          color: color,
          lineWidth: 3,
          crosshairMarkerVisible: true,
          crosshairMarkerRadius: 6,
          lastValueVisible: true,
          priceLineVisible: false,
          title: symbol.replace('USDT', ''),
        });

        seriesRefs.current.set(symbol, series);
      });

      const handleResize = () => {
        if (chartContainerRef.current && chart) {
          chart.applyOptions({
            width: chartContainerRef.current.clientWidth,
          });
        }
      };

      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
      };
    });

    return () => {
      isMounted = false;
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
        seriesRefs.current.clear();
      }
    };
  }, [isLoading, chartData, topCoins]);

  // Обновление данных графика (линии по цене закрытия, нормализовано к %)
  useEffect(() => {
    if (seriesRefs.current.size === 0 || chartData.size === 0) return;

    chartData.forEach((data, symbol) => {
      const series = seriesRefs.current.get(symbol);
      if (series && data.length > 0) {
        // Нормализуем к процентам от первой свечи
        const basePrice = data[0].close;

        const formattedData = data.map(candle => ({
          time: Math.floor(candle.time / 1000) as any,
          value: ((candle.close - basePrice) / basePrice) * 100,
        }));

        series.setData(formattedData);
      }
    });

    if (chartRef.current) {
      chartRef.current.timeScale().fitContent();
    }
  }, [chartData]);

  // Получаем информацию о топ-5 монетах
  const topGainers = topCoins
    .map(symbol => tickers.find(t => t.symbol === symbol))
    .filter(t => t !== undefined) as TickerData[];

  return (
    <Layout isConnected={isConnected}>
      <div>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">
            Top 5 Gainers - Combined Chart
          </h2>
          <p className="text-sm text-slate-400">
            5 лучших монет по росту за 24ч на одном графике (нормализовано к % изменения, интервал 5м)
          </p>
        </div>

        {/* Legend */}
        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700 mb-6">
          <h3 className="text-sm font-semibold text-white mb-3">Легенда:</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {topGainers.map((ticker, index) => (
              <div key={ticker.symbol} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <div className="flex-1">
                  <div className="text-xs font-semibold text-white">
                    {ticker.symbol.replace('USDT', '')}
                  </div>
                  <div
                    className="text-xs font-semibold"
                    style={{ color: COLORS[index % COLORS.length] }}
                  >
                    +{ticker.priceChangePercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart */}
        {isLoading ? (
          <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 animate-pulse">
            <div className="h-[600px] bg-slate-700 rounded" />
          </div>
        ) : (
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <div
              ref={chartContainerRef}
              className="w-full"
              style={{ minHeight: '600px' }}
            />
          </div>
        )}

        {/* Info Section */}
        <div className="mt-8 text-center text-slate-500 text-sm">
          <p>
            Данные обновляются в реальном времени с Binance через WebSocket
          </p>
          <p className="mt-1 text-xs">
            Каждая монета нормализована к процентному изменению от начальной цены (первой свечи)
          </p>
          <p className="mt-1 text-xs">
            Это позволяет сравнивать динамику монет с разными ценами на одном графике
          </p>
        </div>
      </div>
    </Layout>
  );
}
