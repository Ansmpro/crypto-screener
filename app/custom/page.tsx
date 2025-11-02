'use client';

import { useEffect, useState, useRef } from 'react';
import Layout from '@/components/Layout';
import GridLayout, { Layout as LayoutItem } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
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
  volume?: number;
}

interface WidgetConfig {
  i: string;
  type: 'chart' | 'table' | 'stats';
  symbol?: string;
  title: string;
  isFutures?: boolean;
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
  }, [symbol]);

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
    <div className="w-full h-full bg-[#1a1a1a] rounded border border-[#2a2a2a] relative">
      <div className="drag-handle flex justify-between items-center p-2 border-b border-[#2a2a2a] cursor-move">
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
      <div ref={chartContainerRef} className="w-full h-full" />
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
      <div className="drag-handle flex justify-between items-center p-2 border-b border-[#2a2a2a] cursor-move">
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

export default function CustomDashboard() {
  const [layout, setLayout] = useState<LayoutItem[]>([]);
  const [widgets, setWidgets] = useState<WidgetConfig[]>([]);
  const [isConnected, setIsConnected] = useState(true);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [gridWidth, setGridWidth] = useState(1920);
  const [terminalInput, setTerminalInput] = useState('');
  const [showTerminal, setShowTerminal] = useState(false);
  const terminalInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut to open terminal (] or `)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for ] or ` key
      if (e.key === ']' || e.key === '`' || e.key === 'ё' || e.key === 'ъ') {
        e.preventDefault();
        setShowTerminal(true);
        setTimeout(() => {
          terminalInputRef.current?.focus();
        }, 100);
      }
      // ESC to close terminal
      if (e.key === 'Escape' && showTerminal) {
        setShowTerminal(false);
        setTerminalInput('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTerminal]);

  // Update grid width on window resize
  useEffect(() => {
    const handleResize = () => {
      setGridWidth(window.innerWidth);
    };

    setGridWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load from localStorage
  useEffect(() => {
    const savedLayout = localStorage.getItem('customDashboardLayout');
    const savedWidgets = localStorage.getItem('customDashboardWidgets');

    if (savedLayout && savedWidgets) {
      setLayout(JSON.parse(savedLayout));
      setWidgets(JSON.parse(savedWidgets));
    } else {
      // Default layout - 100 columns, pixel-perfect positioning
      const defaultLayout: LayoutItem[] = [
        { i: 'chart-BTCUSDT', x: 0, y: 0, w: 50, h: 24, minW: 25, minH: 15 },
        { i: 'chart-ETHUSDT', x: 50, y: 0, w: 50, h: 24, minW: 25, minH: 15 },
        { i: 'table-1', x: 0, y: 24, w: 100, h: 18, minW: 30, minH: 12 },
      ];
      const defaultWidgets: WidgetConfig[] = [
        { i: 'chart-BTCUSDT', type: 'chart', symbol: 'BTCUSDT', title: 'BTC' },
        { i: 'chart-ETHUSDT', type: 'chart', symbol: 'ETHUSDT', title: 'ETH' },
        { i: 'table-1', type: 'table', title: 'Top Gainers' },
      ];
      setLayout(defaultLayout);
      setWidgets(defaultWidgets);
    }
  }, []);

  const handleLayoutChange = (newLayout: LayoutItem[]) => {
    setLayout(newLayout);
    localStorage.setItem('customDashboardLayout', JSON.stringify(newLayout));
  };

  const addWidget = (type: 'chart' | 'table', symbol?: string, isFutures?: boolean) => {
    const id = `${type}-${symbol}-${isFutures ? 'F' : 'S'}-${Date.now()}`;
    const newWidget: WidgetConfig = {
      i: id,
      type,
      symbol,
      title: symbol ? symbol.replace('USDT', '') : 'Widget',
      isFutures,
    };

    const newLayoutItem: LayoutItem = {
      i: id,
      x: 0,
      y: Infinity, // Puts at bottom
      w: type === 'chart' ? 50 : 100,
      h: type === 'chart' ? 24 : 18,
      minW: type === 'chart' ? 25 : 30,
      minH: type === 'chart' ? 15 : 12,
    };

    setWidgets(prev => {
      const updated = [...prev, newWidget];
      localStorage.setItem('customDashboardWidgets', JSON.stringify(updated));
      return updated;
    });

    setLayout(prev => {
      const updated = [...prev, newLayoutItem];
      localStorage.setItem('customDashboardLayout', JSON.stringify(updated));
      return updated;
    });

    setShowAddMenu(false);
  };

  const removeWidget = (id: string) => {
    setWidgets(prev => {
      const updated = prev.filter(w => w.i !== id);
      localStorage.setItem('customDashboardWidgets', JSON.stringify(updated));
      return updated;
    });

    setLayout(prev => {
      const updated = prev.filter(l => l.i !== id);
      localStorage.setItem('customDashboardLayout', JSON.stringify(updated));
      return updated;
    });
  };

  const clearAllWidgets = () => {
    setWidgets([]);
    setLayout([]);
    localStorage.setItem('customDashboardWidgets', JSON.stringify([]));
    localStorage.setItem('customDashboardLayout', JSON.stringify([]));
  };

  const handleTerminalCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const input = terminalInput.trim().toUpperCase();

    if (!input) {
      setShowTerminal(false);
      return;
    }

    // Check for futures (.F) or spot (.S) suffix
    let symbol = input;
    let isFutures = false;

    if (input.endsWith('.F')) {
      symbol = input.slice(0, -2);
      isFutures = true;
    } else if (input.endsWith('.S')) {
      symbol = input.slice(0, -2);
      isFutures = false;
    }

    // Add USDT if not present
    if (!symbol.endsWith('USDT')) {
      symbol = `${symbol}USDT`;
    }

    // Add chart widget for the symbol
    addWidget('chart', symbol, isFutures);

    // Clear input and close terminal
    setTerminalInput('');
    setShowTerminal(false);
  };

  // Filtered suggestions based on input
  const filteredSymbols = terminalInput.length > 0
    ? ALL_SYMBOLS.filter(s => s.toLowerCase().includes(terminalInput.toLowerCase()))
    : ALL_SYMBOLS;

  return (
    <div className="fixed inset-0 bg-[#121212] flex flex-col">
      {/* Terminal Overlay - 35% width from left */}
      {showTerminal && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => {
            setShowTerminal(false);
            setTerminalInput('');
          }}
        >
          {/* Terminal Container */}
          <div
            className="absolute left-0 top-0 bottom-0 bg-[#0a0a0a] border-r border-[#1a1a1a] shadow-2xl"
            style={{ width: '35%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-full flex flex-col p-4">
              {/* Terminal Input */}
              <form onSubmit={handleTerminalCommand} className="flex items-center gap-2 mb-4">
                <span className="text-[#4ade80] text-sm font-mono opacity-10 animate-pulse">$</span>
                <input
                  ref={terminalInputRef}
                  type="text"
                  value={terminalInput}
                  onChange={(e) => setTerminalInput(e.target.value)}
                  className="flex-1 bg-transparent text-[#4ade80] text-sm font-mono outline-none caret-[#4ade80]"
                  autoComplete="off"
                  style={{
                    caretColor: '#4ade80',
                  }}
                />
              </form>

              {/* Suggestions Grid */}
              <div className="flex-1 overflow-y-auto">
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
          <div className="relative">
            <button
              onClick={() => setShowAddMenu(!showAddMenu)}
              className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs rounded transition-colors"
            >
              + Add Widget
            </button>
            {showAddMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-[#1a1a1a] border border-[#2a2a2a] rounded shadow-xl z-50">
                <div className="p-2">
                  <div className="text-xs font-semibold text-slate-400 mb-2">Charts:</div>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {ALL_SYMBOLS.map(symbol => (
                      <button
                        key={symbol}
                        onClick={() => addWidget('chart', symbol)}
                        className="px-2 py-1 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white rounded text-xs transition-colors"
                      >
                        {symbol.replace('USDT', '')}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs font-semibold text-slate-400 mb-2">Other:</div>
                  <button
                    onClick={() => addWidget('table')}
                    className="w-full px-2 py-1 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white rounded text-xs transition-colors"
                  >
                    Top Gainers Table
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="w-px h-6 bg-[#2a2a2a]" />
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
        </div>
      </div>

      {/* Full Screen Grid Area */}
      <div className="flex-1 overflow-hidden relative">
        <GridLayout
          className="layout"
          layout={layout}
          cols={100}
          rowHeight={10}
          width={gridWidth}
          onLayoutChange={handleLayoutChange}
          draggableHandle=".drag-handle"
          isDraggable={true}
          isResizable={true}
          compactType={null}
          preventCollision={true}
          allowOverlap={true}
          margin={[0, 0]}
          containerPadding={[0, 0]}
          resizeHandles={['s', 'w', 'e', 'n', 'sw', 'nw', 'se', 'ne']}
        >
          {widgets.map(widget => (
            <div key={widget.i}>
              {widget.type === 'chart' && widget.symbol && (
                <ChartWidget
                  symbol={widget.symbol}
                  isFutures={widget.isFutures}
                  onRemove={() => removeWidget(widget.i)}
                />
              )}
              {widget.type === 'table' && (
                <TableWidget onRemove={() => removeWidget(widget.i)} />
              )}
            </div>
          ))}
        </GridLayout>
      </div>
    </div>
  );
}
