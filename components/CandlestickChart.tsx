'use client';

import { useEffect, useRef, useState } from 'react';
import type { IChartApi, ISeriesApi } from 'lightweight-charts';

interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface CandlestickChartProps {
  data: CandleData[];
}

interface HorizontalLine {
  id: string;
  price: number;
  y: number;
  color: string;
}

export default function CandlestickChart({ data }: CandlestickChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const [activeLine, setActiveLine] = useState<{
    startPrice: number;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    currentPrice: number;
    percentage: number;
  } | null>(null);
  const [horizontalLines, setHorizontalLines] = useState<HorizontalLine[]>([]);
  const [isLineMode, setIsLineMode] = useState(false);
  const [draggingLineId, setDraggingLineId] = useState<string | null>(null);
  const lineModeRef = useRef(false);
  const draggingLineRef = useRef<string | null>(null);
  const measurementRef = useRef<{
    isDrawing: boolean;
    startPrice: number | null;
    startX: number | null;
    startY: number | null;
  }>({ isDrawing: false, startPrice: null, startX: null, startY: null });

  // Синхронизация ref с state
  useEffect(() => {
    lineModeRef.current = isLineMode;
  }, [isLineMode]);

  useEffect(() => {
    draggingLineRef.current = draggingLineId;
  }, [draggingLineId]);

  // Обработка перетаскивания линий
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!draggingLineRef.current || !chartContainerRef.current || !seriesRef.current) return;

      const rect = chartContainerRef.current.getBoundingClientRect();
      const y = e.clientY - rect.top;

      const price = seriesRef.current.coordinateToPrice(y);
      if (price !== null && price !== undefined) {
        setHorizontalLines(prev =>
          prev.map(line =>
            line.id === draggingLineRef.current
              ? { ...line, price: price, y: y }
              : line
          )
        );
      }
    };

    const handleMouseUp = () => {
      setDraggingLineId(null);
      draggingLineRef.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    let isMounted = true;
    let chart: IChartApi | null = null;
    let series: ISeriesApi<'Candlestick'> | null = null;

    // Динамический импорт lightweight-charts только на клиенте
    import('lightweight-charts').then((LightweightCharts) => {
      if (!chartContainerRef.current || !isMounted) return;

      // Создаем график
      chart = LightweightCharts.createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: 200,
        layout: {
          background: { color: 'transparent' },
          textColor: '#9CA3AF',
        },
        grid: {
          vertLines: { color: '#1E293B' },
          horzLines: { color: '#1E293B' },
        },
        timeScale: {
          borderColor: '#334155',
          timeVisible: true,
        },
        rightPriceScale: {
          borderColor: '#334155',
        },
      });

      // Создаем свечную серию (API v5.x)
      series = chart.addSeries(LightweightCharts.CandlestickSeries, {
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderUpColor: '#22c55e',
        borderDownColor: '#ef4444',
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
      });

      chartRef.current = chart;
      seriesRef.current = series;

      // Обработка изменения размера
      const handleResize = () => {
        if (chartContainerRef.current && chart) {
          chart.applyOptions({
            width: chartContainerRef.current.clientWidth,
          });
        }
      };

      window.addEventListener('resize', handleResize);

      // Обработка измерения с Shift + клик и удержание
      let isShiftPressed = false;

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Shift') {
          isShiftPressed = true;
        }
      };

      const handleKeyUp = (e: KeyboardEvent) => {
        if (e.key === 'Shift') {
          isShiftPressed = false;
          // Когда отпускаем Shift - очищаем линию
          measurementRef.current.isDrawing = false;
          measurementRef.current.startPrice = null;
          measurementRef.current.startX = null;
          measurementRef.current.startY = null;
          setActiveLine(null);
        }
      };

      // Обработка клика на графике
      const handleChartClick = (param: any) => {
        if (!param.point || !series) return;

        const price = series.coordinateToPrice(param.point.y);
        if (price === null || price === undefined) return;

        // Режим рисования горизонтальной линии
        if (lineModeRef.current) {
          const newLine: HorizontalLine = {
            id: Date.now().toString(),
            price: price,
            y: param.point.y,
            color: '#3b82f6', // Синий цвет по умолчанию
          };
          setHorizontalLines(prev => [...prev, newLine]);
          // НЕ выключаем режим, чтобы можно было рисовать несколько линий
          return;
        }

        // Режим измерения с Shift
        if (isShiftPressed) {
          measurementRef.current.isDrawing = true;
          measurementRef.current.startPrice = price;
          measurementRef.current.startX = param.point.x;
          measurementRef.current.startY = param.point.y;
        }
      };

      // Отслеживание движения мыши для рисования линии в реальном времени
      const handleCrosshairMove = (param: any) => {
        if (!param.point || !series) return;

        // Перетаскивание горизонтальной линии
        if (draggingLineRef.current) {
          const currentPrice = series.coordinateToPrice(param.point.y);
          if (currentPrice !== null && currentPrice !== undefined) {
            setHorizontalLines(prev =>
              prev.map(line =>
                line.id === draggingLineRef.current
                  ? { ...line, price: currentPrice, y: param.point.y }
                  : line
              )
            );
          }
          return;
        }

        // Режим измерения с Shift
        if (!isShiftPressed || !measurementRef.current.isDrawing) {
          return;
        }

        const currentPrice = series.coordinateToPrice(param.point.y);
        if (currentPrice !== null && currentPrice !== undefined && measurementRef.current.startPrice !== null) {
          const percentage = ((currentPrice - measurementRef.current.startPrice) / measurementRef.current.startPrice) * 100;

          setActiveLine({
            startPrice: measurementRef.current.startPrice,
            startX: measurementRef.current.startX!,
            startY: measurementRef.current.startY!,
            currentX: param.point.x,
            currentY: param.point.y,
            currentPrice: currentPrice,
            percentage: percentage,
          });
        }
      };

      // Подписываемся на события
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
      chart.subscribeClick(handleChartClick);
      chart.subscribeCrosshairMove(handleCrosshairMove);
    });

    return () => {
      isMounted = false;
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
        seriesRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (seriesRef.current && data.length > 0) {
      // Преобразуем время из миллисекунд в секунды для lightweight-charts
      const formattedData = data.map(candle => ({
        time: Math.floor(candle.time / 1000) as any,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      }));

      seriesRef.current.setData(formattedData);

      // Автоматически подгоняем масштаб
      if (chartRef.current) {
        chartRef.current.timeScale().fitContent();
      }
    }
  }, [data]);

  const handleDeleteLine = (id: string) => {
    setHorizontalLines(prev => prev.filter(line => line.id !== id));
  };

  return (
    <div className="relative w-full">
      {/* Кнопка рисования горизонтальной линии */}
      <button
        onClick={() => setIsLineMode(!isLineMode)}
        className={`absolute top-2 left-2 z-20 p-2 rounded-lg border transition-colors ${
          isLineMode
            ? 'bg-blue-600 border-blue-400 text-white'
            : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
        }`}
        title="Нарисовать горизонтальную линию"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <line
            x1="2"
            y1="10"
            x2="18"
            y2="10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div
        ref={chartContainerRef}
        className="w-full"
        style={{ minHeight: '200px' }}
      />

      {/* Горизонтальные линии */}
      {horizontalLines.map((line) => (
        <div key={line.id} className="absolute top-0 left-0 w-full" style={{ zIndex: 9 }}>
          {/* Интерактивная область для захвата линии */}
          <div
            className="absolute w-full cursor-ns-resize"
            style={{
              top: `${line.y - 8}px`,
              height: '16px',
            }}
            onMouseDown={() => setDraggingLineId(line.id)}
            onMouseUp={() => setDraggingLineId(null)}
          />
          <svg className="w-full h-full pointer-events-none">
            <line
              x1="0"
              y1={line.y}
              x2="100%"
              y2={line.y}
              stroke={line.color}
              strokeWidth="1.5"
              strokeDasharray="5,3"
            />
          </svg>
          <div
            className="absolute flex items-center gap-2 pointer-events-auto"
            style={{
              top: `${line.y - 12}px`,
              right: '4px',
            }}
          >
            <button
              onClick={() => handleDeleteLine(line.id)}
              className="w-5 h-5 rounded bg-red-600 hover:bg-red-700 text-white text-xs flex items-center justify-center"
              title="Удалить линию"
            >
              ×
            </button>
            <div
              className="px-2 py-0.5 rounded text-xs font-mono font-semibold cursor-ns-resize"
              style={{
                backgroundColor: line.color,
                color: 'white',
              }}
              onMouseDown={() => setDraggingLineId(line.id)}
            >
              ${line.price.toFixed(2)}
            </div>
          </div>
        </div>
      ))}

      {/* Активная линейка (пока держим Shift) */}
      {activeLine && (
        <>
          <svg
            className="absolute top-0 left-0 w-full h-full pointer-events-none"
            style={{ zIndex: 10 }}
          >
            <line
              x1={activeLine.startX}
              y1={activeLine.startY}
              x2={activeLine.currentX}
              y2={activeLine.currentY}
              stroke={activeLine.percentage >= 0 ? '#22c55e' : '#ef4444'}
              strokeWidth="2"
            />
            <circle
              cx={activeLine.startX}
              cy={activeLine.startY}
              r="3"
              fill={activeLine.percentage >= 0 ? '#22c55e' : '#ef4444'}
            />
            <circle
              cx={activeLine.currentX}
              cy={activeLine.currentY}
              r="3"
              fill={activeLine.percentage >= 0 ? '#22c55e' : '#ef4444'}
            />
          </svg>
          <div
            className={`absolute border rounded-lg px-3 py-2 text-sm font-mono font-bold pointer-events-none ${
              activeLine.percentage >= 0
                ? 'bg-green-500/95 border-green-300 text-white'
                : 'bg-red-500/95 border-red-300 text-white'
            }`}
            style={{
              top: `${Math.min(activeLine.startY, activeLine.currentY) - 40}px`,
              left: `${(activeLine.startX + activeLine.currentX) / 2}px`,
              transform: 'translateX(-50%)',
              zIndex: 11,
            }}
          >
            {activeLine.percentage >= 0 ? '+' : ''}
            {activeLine.percentage.toFixed(2)}%
          </div>
        </>
      )}

      {/* Подсказка режима линии */}
      {isLineMode && (
        <div className="absolute bottom-2 left-2 bg-blue-900/90 border border-blue-700 rounded px-3 py-2 text-xs text-blue-200 pointer-events-none z-20">
          Кликните на графике, чтобы нарисовать горизонтальную линию
        </div>
      )}
    </div>
  );
}
