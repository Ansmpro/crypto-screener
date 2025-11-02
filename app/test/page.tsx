'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';

interface ComparisonData {
  symbol: string;
  wsPrice: number;
  wsTime: string;
  apiPrice: number;
  apiTime: string;
  difference: number;
  delay: number;
}

export default function TestPage() {
  const [comparisons, setComparisons] = useState<ComparisonData[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const symbol = 'BTCUSDT';
    const ws = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@ticker`);

    ws.onopen = () => {
      console.log('WebSocket connected for testing');
      setIsConnected(true);
    };

    ws.onmessage = async (event) => {
      const wsData = JSON.parse(event.data);
      const wsTime = new Date();
      const wsPrice = parseFloat(wsData.c);

      // Сразу же запрашиваем данные через REST API
      try {
        const apiStartTime = Date.now();
        const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`);
        const apiData = await response.json();
        const apiTime = new Date();
        const apiPrice = parseFloat(apiData.price);
        const apiDelay = Date.now() - apiStartTime;

        const difference = Math.abs(wsPrice - apiPrice);
        const percentDiff = (difference / wsPrice) * 100;

        const comparison: ComparisonData = {
          symbol,
          wsPrice,
          wsTime: wsTime.toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            fractionalSecondDigits: 3
          }),
          apiPrice,
          apiTime: apiTime.toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            fractionalSecondDigits: 3
          }),
          difference: percentDiff,
          delay: apiDelay,
        };

        setComparisons(prev => [comparison, ...prev].slice(0, 20)); // Keep last 20
      } catch (error) {
        console.error('Error fetching API data:', error);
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

  const avgDifference = comparisons.length > 0
    ? comparisons.reduce((sum, c) => sum + c.difference, 0) / comparisons.length
    : 0;

  const avgDelay = comparisons.length > 0
    ? comparisons.reduce((sum, c) => sum + c.delay, 0) / comparisons.length
    : 0;

  return (
    <Layout isConnected={isConnected}>
      <div>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">
            WebSocket vs REST API - Тест задержки
          </h2>
          <p className="text-sm text-slate-400">
            Сравнение данных BTC между WebSocket и REST API Binance
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <div className="text-xs text-slate-400 mb-1">Среднее расхождение цены</div>
            <div className="text-2xl font-bold text-white">
              {avgDifference.toFixed(6)}%
            </div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <div className="text-xs text-slate-400 mb-1">Средняя задержка REST API</div>
            <div className="text-2xl font-bold text-white">
              {avgDelay.toFixed(0)}ms
            </div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <div className="text-xs text-slate-400 mb-1">Обновлений получено</div>
            <div className="text-2xl font-bold text-white">
              {comparisons.length}
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="bg-slate-800/50 rounded-lg border border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-300">Время WS</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-300">Цена WS</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-300">Время API</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-300">Цена API</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-300">Разница %</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-300">Задержка API</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map((comp, index) => (
                  <tr key={index} className="border-t border-slate-700">
                    <td className="px-4 py-3 text-sm text-slate-400 font-mono">{comp.wsTime}</td>
                    <td className="px-4 py-3 text-sm text-white font-mono">${comp.wsPrice.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-slate-400 font-mono">{comp.apiTime}</td>
                    <td className="px-4 py-3 text-sm text-white font-mono">${comp.apiPrice.toLocaleString()}</td>
                    <td className={`px-4 py-3 text-sm font-mono font-semibold ${
                      comp.difference < 0.001 ? 'text-green-400' :
                      comp.difference < 0.01 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {comp.difference.toFixed(6)}%
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-400 font-mono">{comp.delay}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Info */}
        <div className="mt-8 text-center text-slate-500 text-sm">
          <p className="mb-2">
            <strong className="text-slate-400">WebSocket</strong> - обновления в реальном времени (~100-500ms задержка от биржи)
          </p>
          <p>
            <strong className="text-slate-400">REST API</strong> - запрос-ответ (зависит от сети, обычно 50-200ms)
          </p>
          <p className="mt-4 text-xs text-slate-600">
            WebSocket обновляется каждую секунду автоматически. REST API запрашивается синхронно при каждом WS обновлении.
          </p>
          <p className="mt-2 text-xs text-slate-600">
            Зеленый = отличная точность (&lt;0.001%), Желтый = хорошая (&lt;0.01%), Красный = заметная разница
          </p>
        </div>
      </div>
    </Layout>
  );
}
