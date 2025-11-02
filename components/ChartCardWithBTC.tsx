'use client';

import { useEffect, useRef, useState } from 'react';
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

interface ChartCardProps {
  symbol: string;
  ticker?: TickerData;
  interval?: string;
}

interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export default function ChartCardWithBTC({ symbol, ticker, interval = '1m' }: ChartCardProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const btcSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const [candleData, setCandleData] = useState<CandleData[]>([]);
  const [btcData, setBtcData] = useState<CandleData[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(true);
  const [priceRange, setPriceRange] = useState<number>(0);

  // Загрузка исторических данных для основной монеты
  useEffect(() => {
    const fetchKlines = async () => {
      try {
        // Получаем свечи за последний час (интервал 1м)
        const response = await fetch(
          `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=60`
        );
        const data = await response.json();

        const formattedData: CandleData[] = data.map((candle: any[]) => ({
          time: candle[0], // timestamp
          open: parseFloat(candle[1]),
          high: parseFloat(candle[2]),
          low: parseFloat(candle[3]),
          close: parseFloat(candle[4]),
          volume: parseFloat(candle[5]), // volume
        }));

        setCandleData(formattedData);

        // Вычисляем price range (макс - мин за период)
        if (formattedData.length > 0) {
          const highs = formattedData.map(c => c.high);
          const lows = formattedData.map(c => c.low);
          const maxHigh = Math.max(...highs);
          const minLow = Math.min(...lows);
          const range = ((maxHigh - minLow) / minLow) * 100;
          setPriceRange(range);
        }

        setIsLoadingChart(false);
      } catch (error) {
        console.error('Error fetching klines:', error);
        setIsLoadingChart(false);
      }
    };

    fetchKlines();
  }, [symbol, interval]);

  // Загрузка данных BTC фьючерса
  useEffect(() => {
    const fetchBTCFutures = async () => {
      try {
        const response = await fetch(
          `https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=${interval}&limit=60`
        );
        const data = await response.json();

        const formattedData: CandleData[] = data.map((candle: any[]) => ({
          time: candle[0],
          open: parseFloat(candle[1]),
          high: parseFloat(candle[2]),
          low: parseFloat(candle[3]),
          close: parseFloat(candle[4]),
        }));

        setBtcData(formattedData);
      } catch (error) {
        console.error('Error fetching BTC futures:', error);
      }
    };

    fetchBTCFutures();
  }, [interval]);

  // Создание графика
  useEffect(() => {
    if (!chartContainerRef.current || isLoadingChart) return;

    let isMounted = true;
    let chart: IChartApi | null = null;
    let series: ISeriesApi<'Candlestick'> | null = null;

    import('lightweight-charts').then((LightweightCharts) => {
      if (!chartContainerRef.current || !isMounted) return;

      chart = LightweightCharts.createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: 180,
        layout: {
          background: { color: 'transparent' },
          textColor: '#64748b',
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

      // Add BTC futures line series (фоновый график)
      const btcSeries = chart.addSeries(LightweightCharts.LineSeries, {
        color: 'rgba(147, 51, 234, 0.22)', // Purple with 22% opacity
        lineWidth: 2,
        priceScaleId: 'btc',
        crosshairMarkerVisible: false,
        lastValueVisible: false,
        priceLineVisible: false,
      });

      // Configure BTC price scale
      chart.priceScale('btc').applyOptions({
        scaleMargins: {
          top: 0.1,
          bottom: 0.3,
        },
        visible: false, // Hide BTC price labels
      });

      series = chart.addSeries(LightweightCharts.CandlestickSeries, {
        upColor: '#10b981',
        downColor: '#ef4444',
        borderUpColor: '#10b981',
        borderDownColor: '#ef4444',
        wickUpColor: '#10b981',
        wickDownColor: '#ef4444',
      });

      // Add volume series
      const volumeSeries = chart.addSeries(LightweightCharts.HistogramSeries, {
        color: '#26a69a',
        priceFormat: {
          type: 'volume',
        },
        priceScaleId: '', // Use separate scale for volume
      });

      chart.priceScale('').applyOptions({
        scaleMargins: {
          top: 0.7, // Volume takes bottom 30%
          bottom: 0,
        },
      });

      chartRef.current = chart;
      seriesRef.current = series;
      btcSeriesRef.current = btcSeries;
      volumeSeriesRef.current = volumeSeries;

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
        seriesRef.current = null;
        btcSeriesRef.current = null;
        volumeSeriesRef.current = null;
      }
    };
  }, [isLoadingChart]);

  // Обновление данных BTC графика
  useEffect(() => {
    if (btcSeriesRef.current && btcData.length > 0) {
      const formattedData = btcData.map(candle => ({
        time: Math.floor(candle.time / 1000) as any,
        value: candle.close,
      }));

      btcSeriesRef.current.setData(formattedData);
    }
  }, [btcData]);

  // Обновление данных основного графика
  useEffect(() => {
    if (seriesRef.current && candleData.length > 0) {
      const formattedData = candleData.map(candle => ({
        time: Math.floor(candle.time / 1000) as any,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      }));

      seriesRef.current.setData(formattedData);

      // Update volume data
      if (volumeSeriesRef.current) {
        const volumeData = candleData.map(candle => ({
          time: Math.floor(candle.time / 1000) as any,
          value: candle.volume || 0,
          color: candle.close >= candle.open ? '#10b98180' : '#ef444480', // Green for up, red for down
        }));
        volumeSeriesRef.current.setData(volumeData);
      }

      // Add horizontal price line at current price
      if (ticker && candleData.length > 0) {
        const lastCandle = candleData[candleData.length - 1];
        seriesRef.current.createPriceLine({
          price: ticker.price,
          color: ticker.priceChangePercent >= 0 ? '#10b981' : '#ef4444',
          lineWidth: 1,
          lineStyle: 2, // Dashed line
          axisLabelVisible: true,
          title: '',
        });
      }

      if (chartRef.current) {
        chartRef.current.timeScale().fitContent();
      }
    }
  }, [candleData, ticker]);

  if (!ticker) {
    return (
      <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 animate-pulse">
        <div className="h-6 bg-slate-700 rounded w-24 mb-3" />
        <div className="h-8 bg-slate-700 rounded w-32 mb-2" />
        <div className="h-40 bg-slate-700 rounded w-full" />
      </div>
    );
  }

  const isPositive = ticker.priceChangePercent >= 0;

  // Форматирование объема
  const formatVolume = (vol: number) => {
    if (vol >= 1000000) return `${(vol / 1000000).toFixed(0)}M`;
    if (vol >= 1000) return `${(vol / 1000).toFixed(0)}K`;
    return vol.toFixed(0);
  };

  return (
    <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700 hover:border-slate-600 transition-all duration-200 relative group">
      {/* Side Action Icons */}
      <div className="absolute left-1 top-1/2 -translate-y-1/2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
        {/* Pin */}
        <button
          className="w-6 h-6 rounded bg-slate-700/80 hover:bg-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          title="Закрепить"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 9V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"></path>
            <path d="M6 9h12l-1 7H7L6 9z"></path>
            <line x1="12" y1="16" x2="12" y2="22"></line>
          </svg>
        </button>

        {/* Chart/Maximize */}
        <button
          className="w-6 h-6 rounded bg-slate-700/80 hover:bg-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          title="Развернуть график"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 3 21 3 21 9"></polyline>
            <polyline points="9 21 3 21 3 15"></polyline>
            <line x1="21" y1="3" x2="14" y2="10"></line>
            <line x1="3" y1="21" x2="10" y2="14"></line>
          </svg>
        </button>

        {/* Alert/Bell */}
        <button
          className="w-6 h-6 rounded bg-slate-700/80 hover:bg-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          title="Установить алерт"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
        </button>

        {/* Copy */}
        <button
          className="w-6 h-6 rounded bg-slate-700/80 hover:bg-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          title="Копировать символ"
          onClick={() => navigator.clipboard.writeText(ticker.symbol)}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
        </button>

        {/* Info */}
        <button
          className="w-6 h-6 rounded bg-slate-700/80 hover:bg-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          title="Информация"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
        </button>

        {/* Add/Plus */}
        <button
          className="w-6 h-6 rounded bg-slate-700/80 hover:bg-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          title="Добавить"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap gap-1.5 mb-2">
        {/* Price Range Badge with fire/lightning indicators */}
        <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
          priceRange > 7 ? 'bg-red-500/20 border-red-500 text-red-400' :
          priceRange > 5 ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400' :
          priceRange > 3 ? 'bg-green-500/20 border-green-500 text-green-400' :
          'bg-slate-700 border-slate-600 text-slate-300'
        }`}>
          {priceRange.toFixed(2)}
          {priceRange > 7 && <span className="ml-1">⚡</span>}
          {priceRange > 5 && priceRange <= 7 && <span className="ml-1">🔥</span>}
        </span>

        {/* Price Change % */}
        <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold ${
          Math.abs(ticker.priceChangePercent) > 5
            ? 'bg-yellow-500/20 border border-yellow-500 text-yellow-400'
            : 'bg-slate-700/50 border border-slate-600 text-slate-300'
        }`}>
          {Math.abs(ticker.priceChangePercent).toFixed(2)}
          {Math.abs(ticker.priceChangePercent) > 5 && <span className="ml-1">🔥</span>}
        </span>

        {/* Volume */}
        <span className="px-2.5 py-1 rounded-full bg-slate-700/50 border border-slate-600 text-slate-300 text-xs font-mono">
          {formatVolume(ticker.volume)}
        </span>

        {/* BTC Indicator */}
        <span className="px-2.5 py-1 rounded-full bg-purple-500/20 border border-purple-500 text-purple-400 text-xs font-mono font-semibold">
          BTC
        </span>
      </div>

      {/* Header */}
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="text-base font-bold text-white">
            {ticker.symbol.replace('USDT', '')}
          </h3>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-white">
              ${ticker.price.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: ticker.price < 1 ? 6 : 2,
              })}
            </span>
            <span
              className={`text-xs font-semibold ${
                isPositive ? 'text-green-400' : 'text-red-400'
              }`}
            >
              {isPositive ? '+' : ''}
              {ticker.priceChangePercent.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div>
        {isLoadingChart ? (
          <div className="h-[180px] bg-slate-700 rounded animate-pulse" />
        ) : (
          <div
            ref={chartContainerRef}
            className="w-full"
            style={{ minHeight: '180px' }}
          />
        )}
      </div>
    </div>
  );
}
