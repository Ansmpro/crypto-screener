'use client';

import { useEffect, useState, useRef } from 'react';
import { Rnd } from 'react-rnd';
import type { IChartApi, ISeriesApi } from 'lightweight-charts';

interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

interface WidgetConfig {
  id: string;
  type: 'chart' | 'table' | 'heatmap' | 'focus';
  symbol?: string;
  title: string;
  isFutures?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TickerData {
  symbol: string;
  price: number;
  priceChange: number;
  priceChangePercent: number;
  volume: number;
  high: number;
  low: number;
}

interface HeatmapCoin {
  symbol: string;
  priceChangePercent: number;
  quoteVolume: number;
  lastPrice: number;
}

const ALL_SYMBOLS = [
  'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT',
  'ADAUSDT', 'DOGEUSDT', 'MATICUSDT', 'DOTUSDT', 'LTCUSDT',
];

// Chart Widget Component
function ChartWidget({ symbol, isFutures, onRemove }: { symbol: string; isFutures?: boolean; onRemove: () => void }) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const [candleData, setCandleData] = useState<CandleData[]>([]);
  const [price, setPrice] = useState<number>(0);

  useEffect(() => {
    const fetchKlines = async () => {
      try {
        const baseUrl = isFutures
          ? 'https://fapi.binance.com/fapi/v1/klines'
          : 'https://api.binance.com/api/v3/klines';
        const url = `${baseUrl}?symbol=${symbol}&interval=5m&limit=60`;
        console.log(`Fetching ${isFutures ? 'futures' : 'spot'} data for ${symbol}:`, url);
        const response = await fetch(url);
        const data = await response.json();

        if (data.code) {
          console.error('API Error:', data);
          return;
        }

        const formattedData: CandleData[] = data.map((candle: any[]) => ({
          time: candle[0],
          open: parseFloat(candle[1]),
          high: parseFloat(candle[2]),
          low: parseFloat(candle[3]),
          close: parseFloat(candle[4]),
          volume: parseFloat(candle[5]),
        }));

        setCandleData(formattedData);
        if (formattedData.length > 0) {
          setPrice(formattedData[formattedData.length - 1].close);
        }
      } catch (error) {
        console.error('Error fetching klines:', error);
      }
    };

    fetchKlines();
    const interval = setInterval(fetchKlines, 60000);
    return () => clearInterval(interval);
  }, [symbol, isFutures]);

  useEffect(() => {
    if (!chartContainerRef.current || candleData.length === 0) return;

    let isMounted = true;
    let resizeObserver: ResizeObserver | null = null;

    import('lightweight-charts').then((LightweightCharts) => {
      if (!chartContainerRef.current || !isMounted) return;

      const chart = LightweightCharts.createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: chartContainerRef.current.clientHeight - 40,
        layout: {
          background: { color: '#121212' },
          textColor: '#eaeaea',
          fontFamily: "'Courier New', Courier, monospace",
        },
        watermark: { visible: false },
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
        },
      });

      const series = chart.addSeries(LightweightCharts.CandlestickSeries, {
        upColor: '#10b981',
        downColor: '#ef4444',
        borderUpColor: '#10b981',
        borderDownColor: '#ef4444',
        wickUpColor: '#10b981',
        wickDownColor: '#ef4444',
      });

      const volumeSeries = chart.addSeries(LightweightCharts.HistogramSeries, {
        color: '#26a69a',
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      });

      chart.priceScale('').applyOptions({
        scaleMargins: { top: 0.7, bottom: 0 },
      });

      const formattedData = candleData.map(candle => ({
        time: Math.floor(candle.time / 1000) as any,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      }));

      const volumeData = candleData.map(candle => ({
        time: Math.floor(candle.time / 1000) as any,
        value: candle.volume || 0,
        color: candle.close >= candle.open ? '#10b98180' : '#ef444480',
      }));

      series.setData(formattedData);
      volumeSeries.setData(volumeData);
      chart.timeScale().fitContent();

      chartRef.current = chart;
      seriesRef.current = series;
      volumeSeriesRef.current = volumeSeries;

      const handleResize = () => {
        if (chartContainerRef.current && chart && isMounted) {
          try {
            chart.applyOptions({
              width: chartContainerRef.current.clientWidth,
              height: chartContainerRef.current.clientHeight - 40,
            });
          } catch (e) {
            // Chart already disposed
          }
        }
      };

      if (chartContainerRef.current) {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(chartContainerRef.current);
      }
    });

    return () => {
      isMounted = false;
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (chartRef.current) {
        try {
          chartRef.current.remove();
        } catch (e) {
          // Chart already disposed
        }
        chartRef.current = null;
        seriesRef.current = null;
        volumeSeriesRef.current = null;
      }
    };
  }, [candleData]);

  const displaySymbol = symbol.replace('USDT', '') + (isFutures ? '.F' : '.S');

  return (
    <div className="w-full h-full bg-[#1a1a1a] rounded border border-[#2a2a2a] relative flex flex-col">
      <div className="flex justify-between items-center p-2 border-b border-[#2a2a2a] cursor-move flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white">{displaySymbol}</span>
          <span className="text-xs text-slate-400">${price.toLocaleString()}</span>
        </div>
        <button
          onClick={onRemove}
          className="text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
          title="Удалить виджет"
        >
          ✕
        </button>
      </div>
      <div ref={chartContainerRef} className="flex-1" />
    </div>
  );
}

// Table Widget Component
function TableWidget({ onRemove }: { onRemove: () => void }) {
  const [tickers, setTickers] = useState<TickerData[]>([]);

  useEffect(() => {
    const streams = ALL_SYMBOLS.map(s => `${s.toLowerCase()}@ticker`).join('/');
    const ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`);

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

    return () => ws.close();
  }, []);

  return (
    <div className="w-full h-full bg-[#1a1a1a] rounded border border-[#2a2a2a] flex flex-col">
      <div className="flex justify-between items-center p-2 border-b border-[#2a2a2a] cursor-move flex-shrink-0">
        <span className="text-sm font-bold text-white">Top Gainers</span>
        <button
          onClick={onRemove}
          className="text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
        >
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-auto p-2">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-700/50">
            <tr>
              <th className="text-left p-1 text-slate-300">Symbol</th>
              <th className="text-right p-1 text-slate-300">Price</th>
              <th className="text-right p-1 text-slate-300">24h %</th>
            </tr>
          </thead>
          <tbody>
            {tickers
              .sort((a, b) => b.priceChangePercent - a.priceChangePercent)
              .map(ticker => (
                <tr key={ticker.symbol} className="border-t border-slate-700">
                  <td className="p-1 text-white font-semibold">{ticker.symbol.replace('USDT', '')}</td>
                  <td className="p-1 text-right text-slate-400">${ticker.price.toFixed(2)}</td>
                  <td className={`p-1 text-right font-semibold ${
                    ticker.priceChangePercent >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {ticker.priceChangePercent >= 0 ? '+' : ''}{ticker.priceChangePercent.toFixed(2)}%
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Heatmap Widget Component
function HeatmapWidget({ onRemove }: { onRemove: () => void }) {
  const [coins, setCoins] = useState<HeatmapCoin[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopCoins = async () => {
      try {
        const response = await fetch('https://api.binance.com/api/v3/ticker/24hr');
        const data = await response.json();

        // Filter only USDT pairs and sort by quote volume
        const usdtPairs = data
          .filter((coin: any) => coin.symbol.endsWith('USDT'))
          .map((coin: any) => ({
            symbol: coin.symbol.replace('USDT', ''),
            priceChangePercent: parseFloat(coin.priceChangePercent),
            quoteVolume: parseFloat(coin.quoteVolume),
            lastPrice: parseFloat(coin.lastPrice),
          }))
          .sort((a: HeatmapCoin, b: HeatmapCoin) => b.quoteVolume - a.quoteVolume)
          .slice(0, 40); // Top 40 coins

        setCoins(usdtPairs);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching heatmap data:', error);
        setLoading(false);
      }
    };

    fetchTopCoins();
    const interval = setInterval(fetchTopCoins, 30000); // Update every 30s
    return () => clearInterval(interval);
  }, []);

  const formatVolume = (volume: number): string => {
    if (volume >= 1e9) return `${(volume / 1e9).toFixed(1)}B`;
    if (volume >= 1e6) return `${(volume / 1e6).toFixed(0)}M`;
    if (volume >= 1e3) return `${(volume / 1e3).toFixed(0)}K`;
    return volume.toFixed(0);
  };

  const getColor = (percent: number): string => {
    if (percent >= 10) return 'bg-green-600';
    if (percent >= 5) return 'bg-green-500';
    if (percent >= 2) return 'bg-green-400';
    if (percent >= 0) return 'bg-green-300';
    if (percent >= -2) return 'bg-red-300';
    if (percent >= -5) return 'bg-red-400';
    if (percent >= -10) return 'bg-red-500';
    return 'bg-red-600';
  };

  const getTextColor = (percent: number): string => {
    const absPercent = Math.abs(percent);
    if (absPercent >= 5) return 'text-white';
    if (absPercent >= 2) return 'text-slate-100';
    return 'text-slate-800';
  };

  // Simple treemap layout algorithm
  const calculateLayout = () => {
    if (coins.length === 0) return [];

    const totalVolume = coins.reduce((sum, coin) => sum + coin.quoteVolume, 0);
    const layout: Array<HeatmapCoin & { width: number; height: number; x: number; y: number }> = [];

    let currentY = 0;
    let rowCoins: Array<HeatmapCoin & { ratio: number }> = [];
    let rowVolume = 0;

    coins.forEach((coin, index) => {
      const ratio = coin.quoteVolume / totalVolume;
      rowCoins.push({ ...coin, ratio });
      rowVolume += ratio;

      // Start new row after accumulating enough volume or reaching certain count
      if (rowVolume >= 0.25 || rowCoins.length >= 8 || index === coins.length - 1) {
        let currentX = 0;
        const rowHeight = Math.max(60, rowVolume * 400); // Height based on volume

        rowCoins.forEach(rowCoin => {
          const width = (rowCoin.ratio / rowVolume) * 100; // Width as percentage
          layout.push({
            ...rowCoin,
            x: currentX,
            y: currentY,
            width,
            height: rowHeight,
          });
          currentX += width;
        });

        currentY += rowHeight;
        rowCoins = [];
        rowVolume = 0;
      }
    });

    return layout;
  };

  const layout = calculateLayout();

  return (
    <div className="w-full h-full bg-[#1a1a1a] rounded border border-[#2a2a2a] flex flex-col">
      <div className="flex justify-between items-center p-2 border-b border-[#2a2a2a] cursor-move flex-shrink-0">
        <span className="text-sm font-bold text-white">Market Heatmap (24h)</span>
        <button
          onClick={onRemove}
          className="text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
        >
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-hidden p-2 relative">
        {loading ? (
          <div className="flex items-center justify-center h-full text-slate-400 text-sm">
            Loading heatmap...
          </div>
        ) : (
          <div className="relative w-full h-full">
            {layout.map((coin, index) => (
              <div
                key={coin.symbol}
                className={`absolute ${getColor(coin.priceChangePercent)} border border-[#0a0a0a] flex flex-col items-center justify-center p-1 hover:opacity-90 transition-opacity cursor-pointer`}
                style={{
                  left: `${coin.x}%`,
                  top: `${coin.y}px`,
                  width: `${coin.width}%`,
                  height: `${coin.height}px`,
                }}
                title={`${coin.symbol}: ${coin.priceChangePercent.toFixed(2)}% | Vol: $${formatVolume(coin.quoteVolume)}`}
              >
                <div className={`font-bold text-xs ${getTextColor(coin.priceChangePercent)}`}>
                  {coin.symbol}
                </div>
                <div className={`font-semibold text-xs ${getTextColor(coin.priceChangePercent)}`}>
                  {coin.priceChangePercent >= 0 ? '+' : ''}{coin.priceChangePercent.toFixed(2)}%
                </div>
                <div className={`text-xs opacity-70 ${getTextColor(coin.priceChangePercent)}`}>
                  ${formatVolume(coin.quoteVolume)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Focus Widget Component
function FocusWidget({ symbol, isFutures, onRemove }: { symbol: string; isFutures?: boolean; onRemove: () => void }) {
  const [currentPrice, setCurrentPrice] = useState(0);
  const [price5mAgo, setPrice5mAgo] = useState(0);
  const [price15mAgo, setPrice15mAgo] = useState(0);
  const [price1hAgo, setPrice1hAgo] = useState(0);
  const [price24hAgo, setPrice24hAgo] = useState(0);
  const [volume24h, setVolume24h] = useState(0);
  const [volume5m, setVolume5m] = useState(0);
  const [sparklineData, setSparklineData] = useState<number[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const baseUrl = isFutures
          ? 'https://fapi.binance.com/fapi/v1'
          : 'https://api.binance.com/api/v3';

        // Fetch 1-minute candles for last 24 hours (1440 candles)
        const response = await fetch(`${baseUrl}/klines?symbol=${symbol}&interval=1m&limit=1440`);
        const data = await response.json();

        if (data.code) {
          console.error('API Error:', data);
          return;
        }

        // Current price (last candle close)
        const current = parseFloat(data[data.length - 1][4]);
        setCurrentPrice(current);

        // 5 minutes ago (5 candles back)
        const p5m = parseFloat(data[data.length - 6][4]);
        setPrice5mAgo(p5m);

        // 15 minutes ago (15 candles back)
        const p15m = parseFloat(data[data.length - 16][4]);
        setPrice15mAgo(p15m);

        // 1 hour ago (60 candles back)
        const p1h = parseFloat(data[data.length - 61][4]);
        setPrice1hAgo(p1h);

        // 24 hours ago (1440 candles back, first candle)
        const p24h = parseFloat(data[0][4]);
        setPrice24hAgo(p24h);

        // Calculate 24h volume (sum of all volumes)
        const vol24h = data.reduce((sum: number, candle: any) => sum + parseFloat(candle[5]), 0);
        setVolume24h(vol24h);

        // Calculate 5m volume (last 5 candles)
        const vol5m = data.slice(-5).reduce((sum: number, candle: any) => sum + parseFloat(candle[5]), 0);
        setVolume5m(vol5m);

        // Sparkline data (last 60 minutes, 1 point per minute)
        const sparkline = data.slice(-60).map((candle: any) => parseFloat(candle[4]));
        setSparklineData(sparkline);

      } catch (error) {
        console.error('Error fetching focus data:', error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [symbol, isFutures]);

  const calculateChange = (current: number, past: number) => {
    if (past === 0) return 0;
    return ((current - past) / past) * 100;
  };

  const formatVolume = (volume: number): string => {
    if (volume >= 1e9) return `${(volume / 1e9).toFixed(2)}B`;
    if (volume >= 1e6) return `${(volume / 1e6).toFixed(2)}M`;
    if (volume >= 1e3) return `${(volume / 1e3).toFixed(2)}K`;
    return volume.toFixed(2);
  };

  const change5m = calculateChange(currentPrice, price5mAgo);
  const change15m = calculateChange(currentPrice, price15mAgo);
  const change1h = calculateChange(currentPrice, price1hAgo);
  const change24h = calculateChange(currentPrice, price24hAgo);

  // Simple sparkline SVG
  const renderSparkline = () => {
    if (sparklineData.length === 0) return null;

    const width = 200;
    const height = 40;
    const padding = 2;

    const min = Math.min(...sparklineData);
    const max = Math.max(...sparklineData);
    const range = max - min;

    const points = sparklineData.map((price, index) => {
      const x = (index / (sparklineData.length - 1)) * (width - padding * 2) + padding;
      const y = height - ((price - min) / range) * (height - padding * 2) - padding;
      return `${x},${y}`;
    }).join(' ');

    const strokeColor = sparklineData[sparklineData.length - 1] >= sparklineData[0] ? '#10b981' : '#ef4444';

    return (
      <svg width={width} height={height} className="w-full">
        <polyline
          points={points}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.5"
        />
      </svg>
    );
  };

  const displaySymbol = symbol.replace('USDT', '') + (isFutures ? '.F' : '.S');

  return (
    <div className="w-full h-full bg-[#1a1a1a] rounded border border-[#2a2a2a] flex flex-col">
      <div className="flex justify-between items-center p-2 border-b border-[#2a2a2a] cursor-move flex-shrink-0">
        <span className="text-sm font-bold text-white">{displaySymbol}</span>
        <button
          onClick={onRemove}
          className="text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
          title="Удалить виджет"
        >
          ✕
        </button>
      </div>
      <div className="flex-1 p-3 overflow-auto">
        {/* Current Price */}
        <div className="mb-3">
          <div className="text-xs text-slate-500 mb-1">Current Price</div>
          <div className="text-2xl font-bold text-white">${currentPrice.toLocaleString()}</div>
        </div>

        {/* Price Changes */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-[#0a0a0a] p-2 rounded">
            <div className="text-xs text-slate-500">5m ago</div>
            <div className="text-sm font-mono text-slate-400">${price5mAgo.toLocaleString()}</div>
            <div className={`text-xs font-semibold ${change5m >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {change5m >= 0 ? '+' : ''}{change5m.toFixed(2)}%
            </div>
          </div>
          <div className="bg-[#0a0a0a] p-2 rounded">
            <div className="text-xs text-slate-500">15m ago</div>
            <div className="text-sm font-mono text-slate-400">${price15mAgo.toLocaleString()}</div>
            <div className={`text-xs font-semibold ${change15m >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {change15m >= 0 ? '+' : ''}{change15m.toFixed(2)}%
            </div>
          </div>
          <div className="bg-[#0a0a0a] p-2 rounded">
            <div className="text-xs text-slate-500">1h ago</div>
            <div className="text-sm font-mono text-slate-400">${price1hAgo.toLocaleString()}</div>
            <div className={`text-xs font-semibold ${change1h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {change1h >= 0 ? '+' : ''}{change1h.toFixed(2)}%
            </div>
          </div>
          <div className="bg-[#0a0a0a] p-2 rounded">
            <div className="text-xs text-slate-500">24h ago</div>
            <div className="text-sm font-mono text-slate-400">${price24hAgo.toLocaleString()}</div>
            <div className={`text-xs font-semibold ${change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {change24h >= 0 ? '+' : ''}{change24h.toFixed(2)}%
            </div>
          </div>
        </div>

        {/* Volumes */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-[#0a0a0a] p-2 rounded">
            <div className="text-xs text-slate-500">24h Volume</div>
            <div className="text-sm font-mono text-blue-400">{formatVolume(volume24h)}</div>
          </div>
          <div className="bg-[#0a0a0a] p-2 rounded">
            <div className="text-xs text-slate-500">5m Volume</div>
            <div className="text-sm font-mono text-blue-400">{formatVolume(volume5m)}</div>
          </div>
        </div>

        {/* Sparkline */}
        <div className="bg-[#0a0a0a] p-2 rounded">
          <div className="text-xs text-slate-500 mb-1">Last 60 minutes</div>
          {renderSparkline()}
        </div>
      </div>
    </div>
  );
}

export default function Terminal2Page() {
  const [widgets, setWidgets] = useState<WidgetConfig[]>([]);
  const [isConnected, setIsConnected] = useState(true);
  const [showTerminal, setShowTerminal] = useState(false);
  const [terminalInput, setTerminalInput] = useState('');
  const terminalInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut to open terminal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ']' || e.key === '`' || e.key === 'ё' || e.key === 'ъ') {
        e.preventDefault();
        setShowTerminal(true);
        setTimeout(() => {
          terminalInputRef.current?.focus();
        }, 100);
      }
      if (e.key === 'Escape' && showTerminal) {
        setShowTerminal(false);
        setTerminalInput('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTerminal]);

  // Load from localStorage
  useEffect(() => {
    const savedWidgets = localStorage.getItem('terminal2Widgets');

    if (savedWidgets) {
      setWidgets(JSON.parse(savedWidgets));
    } else {
      // Default widgets
      const defaultWidgets: WidgetConfig[] = [
        { id: 'chart-BTCUSDT-F', type: 'chart', symbol: 'BTCUSDT', title: 'BTC', isFutures: true, x: 0, y: 0, width: 600, height: 400 },
        { id: 'chart-ETHUSDT-S', type: 'chart', symbol: 'ETHUSDT', title: 'ETH', isFutures: false, x: 620, y: 0, width: 600, height: 400 },
        { id: 'table-1', type: 'table', title: 'Top Gainers', x: 0, y: 420, width: 1220, height: 300 },
      ];
      setWidgets(defaultWidgets);
    }
  }, []);

  const addWidget = (type: 'chart' | 'table' | 'heatmap' | 'focus', symbol?: string, isFutures?: boolean) => {
    const id = `${type}-${symbol || 'widget'}-${isFutures ? 'F' : 'S'}-${Date.now()}`;
    const newWidget: WidgetConfig = {
      id,
      type,
      symbol,
      title: symbol ? symbol.replace('USDT', '') : type === 'heatmap' ? 'Heatmap' : 'Widget',
      isFutures,
      x: 20,
      y: 20,
      width: type === 'chart' ? 600 : type === 'heatmap' ? 900 : type === 'focus' ? 350 : 800,
      height: type === 'chart' ? 400 : type === 'heatmap' ? 600 : type === 'focus' ? 450 : 300,
    };

    setWidgets(prev => {
      const updated = [...prev, newWidget];
      localStorage.setItem('terminal2Widgets', JSON.stringify(updated));
      return updated;
    });
  };

  const removeWidget = (id: string) => {
    setWidgets(prev => {
      const updated = prev.filter(w => w.id !== id);
      localStorage.setItem('terminal2Widgets', JSON.stringify(updated));
      return updated;
    });
  };

  const updateWidgetPosition = (id: string, x: number, y: number, width: number, height: number) => {
    setWidgets(prev => {
      const updated = prev.map(w => w.id === id ? { ...w, x, y, width, height } : w);
      localStorage.setItem('terminal2Widgets', JSON.stringify(updated));
      return updated;
    });
  };

  const clearAllWidgets = () => {
    setWidgets([]);
    localStorage.setItem('terminal2Widgets', JSON.stringify([]));
  };

  const handleTerminalCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const input = terminalInput.trim();

    if (!input) {
      setShowTerminal(false);
      return;
    }

    const upperInput = input.toUpperCase();

    // Check for heatmap command (case insensitive)
    if (upperInput === 'HEAT' || upperInput === 'HEAT +24' || upperInput === 'HEAT+24') {
      addWidget('heatmap');
      setTerminalInput('');
      setShowTerminal(false);
      return;
    }

    // Check for focus command
    if (upperInput.startsWith('FOCUS ')) {
      const symbolPart = upperInput.substring(6).trim(); // Remove "FOCUS "
      let symbol = symbolPart;
      let isFutures = false;

      if (symbolPart.endsWith('.F')) {
        symbol = symbolPart.slice(0, -2);
        isFutures = true;
      } else if (symbolPart.endsWith('.S')) {
        symbol = symbolPart.slice(0, -2);
        isFutures = false;
      }

      if (!symbol.endsWith('USDT')) {
        symbol = `${symbol}USDT`;
      }

      addWidget('focus', symbol, isFutures);
      setTerminalInput('');
      setShowTerminal(false);
      return;
    }

    // Process as symbol
    let symbol = upperInput;
    let isFutures = false;

    if (upperInput.endsWith('.F')) {
      symbol = upperInput.slice(0, -2);
      isFutures = true;
    } else if (upperInput.endsWith('.S')) {
      symbol = upperInput.slice(0, -2);
      isFutures = false;
    }

    if (!symbol.endsWith('USDT')) {
      symbol = `${symbol}USDT`;
    }

    addWidget('chart', symbol, isFutures);

    setTerminalInput('');
    setShowTerminal(false);
  };

  const filteredSymbols = terminalInput.length > 0
    ? ALL_SYMBOLS.filter(s => s.toLowerCase().includes(terminalInput.toLowerCase()))
    : ALL_SYMBOLS;

  return (
    <div className="fixed inset-0 bg-[#121212] flex flex-col">
      {/* Terminal Overlay */}
      {showTerminal && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => {
            setShowTerminal(false);
            setTerminalInput('');
          }}
        >
          <div
            className="absolute left-0 top-0 bottom-0 bg-[#0a0a0a] border-r border-[#1a1a1a] shadow-2xl"
            style={{ width: '35%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-full flex flex-col p-4">
              <form onSubmit={handleTerminalCommand} className="flex items-center gap-2 mb-4">
                <span className="text-[#4ade80] text-sm font-mono opacity-10 animate-pulse">$</span>
                <input
                  ref={terminalInputRef}
                  type="text"
                  value={terminalInput}
                  onChange={(e) => setTerminalInput(e.target.value)}
                  className="flex-1 bg-transparent text-[#4ade80] text-sm font-mono outline-none caret-[#4ade80]"
                  autoComplete="off"
                  style={{ caretColor: '#4ade80' }}
                />
              </form>

              <div className="flex-1 overflow-y-auto">
                {/* Commands Section */}
                {terminalInput.toLowerCase().includes('heat') && !terminalInput.toLowerCase().includes('focus') && (
                  <div className="mb-6 p-3 bg-[#1a1a1a] rounded border border-[#2a2a2a]">
                    <div className="text-sm font-bold text-[#4ade80] mb-2">📊 HEAT - Market Heatmap</div>
                    <div className="text-xs text-slate-400 mb-2">
                      Displays top 40 cryptocurrencies by 24h trading volume
                    </div>
                    <div className="text-xs text-slate-500 space-y-1">
                      <div>• Size = Trading volume</div>
                      <div>• Green = Price up 📈</div>
                      <div>• Red = Price down 📉</div>
                      <div>• Updates every 30s</div>
                    </div>
                    <div className="mt-2 text-xs text-[#4ade80]">
                      Press ENTER to create widget
                    </div>
                  </div>
                )}

                {terminalInput.toLowerCase().includes('focus') && (
                  <div className="mb-6 p-3 bg-[#1a1a1a] rounded border border-[#2a2a2a]">
                    <div className="text-sm font-bold text-[#4ade80] mb-2">🎯 FOCUS - Detailed Ticker View</div>
                    <div className="text-xs text-slate-400 mb-2">
                      Compact widget showing detailed price history for single ticker
                    </div>
                    <div className="text-xs text-slate-500 space-y-1">
                      <div>• Current price + Historical prices</div>
                      <div>• 5m, 15m, 1h, 24h ago with % changes</div>
                      <div>• 24h & 5m volumes</div>
                      <div>• Mini sparkline chart (60min)</div>
                    </div>
                    <div className="mt-2 text-xs text-[#4ade80]">
                      Usage: focus btc.f or focus eth.s
                    </div>
                  </div>
                )}

                {/* Available Commands */}
                {!terminalInput && (
                  <div className="mb-6">
                    <div className="text-xs font-semibold text-slate-500 mb-3">AVAILABLE COMMANDS:</div>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setTerminalInput('heat')}
                        className="w-full text-left px-3 py-2 bg-[#1a1a1a] hover:bg-[#2a2a2a] rounded transition-colors"
                      >
                        <div className="text-xs font-mono text-purple-400">heat</div>
                        <div className="text-xs text-slate-500 mt-1">Market heatmap - Top coins by volume</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTerminalInput('focus ')}
                        className="w-full text-left px-3 py-2 bg-[#1a1a1a] hover:bg-[#2a2a2a] rounded transition-colors"
                      >
                        <div className="text-xs font-mono text-cyan-400">focus [symbol]</div>
                        <div className="text-xs text-slate-500 mt-1">Detailed ticker view with price history</div>
                      </button>
                    </div>
                  </div>
                )}

                <div className="mb-4">
                  <div className="text-xs font-semibold text-slate-500 mb-2">FUTURES (add .F):</div>
                  <div className="grid grid-cols-2 gap-2">
                    {filteredSymbols.map(symbol => (
                      <button
                        key={symbol + '-f'}
                        type="button"
                        onClick={() => {
                          setTerminalInput(symbol.replace('USDT', '') + '.F');
                          setTimeout(() => {
                            handleTerminalCommand({ preventDefault: () => {} } as React.FormEvent);
                          }, 100);
                        }}
                        className="px-3 py-2 bg-[#1a1a1a] hover:bg-[#2a2a2a] text-yellow-400 rounded text-xs font-mono transition-colors"
                      >
                        {symbol.replace('USDT', '')}.F
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-2">SPOT (add .S):</div>
                  <div className="grid grid-cols-2 gap-2">
                    {filteredSymbols.map(symbol => (
                      <button
                        key={symbol + '-s'}
                        type="button"
                        onClick={() => {
                          setTerminalInput(symbol.replace('USDT', '') + '.S');
                          setTimeout(() => {
                            handleTerminalCommand({ preventDefault: () => {} } as React.FormEvent);
                          }, 100);
                        }}
                        className="px-3 py-2 bg-[#1a1a1a] hover:bg-[#2a2a2a] text-cyan-400 rounded text-xs font-mono transition-colors"
                      >
                        {symbol.replace('USDT', '')}.S
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Menu Bar */}
      <div className="h-12 bg-[#1a1a1a] border-b border-[#2a2a2a] flex items-center justify-between px-4 flex-shrink-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowTerminal(true)}
            className="text-[#4ade80] text-sm font-mono hover:opacity-80 transition-opacity"
            title="Open terminal (] or `)"
          >
            &gt; _
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={clearAllWidgets}
            className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs rounded transition-colors"
            title="Удалить все виджеты"
          >
            Clear All
          </button>
          <div className="w-px h-6 bg-[#2a2a2a]" />
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
        </div>
      </div>

      {/* Widgets Area */}
      <div className="flex-1 relative overflow-hidden">
        {widgets.map(widget => (
          <Rnd
            key={widget.id}
            default={{
              x: widget.x,
              y: widget.y,
              width: widget.width,
              height: widget.height,
            }}
            minWidth={300}
            minHeight={200}
            bounds="parent"
            dragHandleClassName="cursor-move"
            onDragStop={(e, d) => {
              updateWidgetPosition(widget.id, d.x, d.y, widget.width, widget.height);
            }}
            onResizeStop={(e, direction, ref, delta, position) => {
              updateWidgetPosition(
                widget.id,
                position.x,
                position.y,
                parseInt(ref.style.width),
                parseInt(ref.style.height)
              );
            }}
            enableResizing={{
              top: true,
              right: true,
              bottom: true,
              left: true,
              topRight: true,
              bottomRight: true,
              bottomLeft: true,
              topLeft: true,
            }}
            style={{
              zIndex: 10,
            }}
          >
            {widget.type === 'chart' && widget.symbol && (
              <ChartWidget
                symbol={widget.symbol}
                isFutures={widget.isFutures}
                onRemove={() => removeWidget(widget.id)}
              />
            )}
            {widget.type === 'table' && (
              <TableWidget onRemove={() => removeWidget(widget.id)} />
            )}
            {widget.type === 'heatmap' && (
              <HeatmapWidget onRemove={() => removeWidget(widget.id)} />
            )}
            {widget.type === 'focus' && widget.symbol && (
              <FocusWidget
                symbol={widget.symbol}
                isFutures={widget.isFutures}
                onRemove={() => removeWidget(widget.id)}
              />
            )}
          </Rnd>
        ))}
      </div>
    </div>
  );
}
