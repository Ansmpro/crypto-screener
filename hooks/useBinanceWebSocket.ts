'use client';

import { useEffect, useState, useRef } from 'react';
import { TickerData } from '@/types/crypto';

const TOP_SYMBOLS = [
  'BTCUSDT',
  'ETHUSDT',
  'BNBUSDT',
  'SOLUSDT',
  'XRPUSDT',
  'ADAUSDT',
  'DOGEUSDT',
  'DOTUSDT',
  'MATICUSDT',
];

export function useBinanceWebSocket() {
  const [tickers, setTickers] = useState<TickerData>({});
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    let isMounted = true;

    const connect = () => {
      if (!isMounted) return;

      // Формируем URL для WebSocket с несколькими тикерами
      const streams = TOP_SYMBOLS.map((symbol) => `${symbol.toLowerCase()}@ticker`).join('/');
      const wsUrl = `wss://stream.binance.com:9443/stream?streams=${streams}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isMounted) return;
        console.log('WebSocket Connected');
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        if (!isMounted) return;
        try {
          const data = JSON.parse(event.data);

          if (data.data) {
            const tickerData = data.data;
            const ticker = {
              symbol: tickerData.s,
              price: tickerData.c,
              priceChangePercent: tickerData.P,
              volume: tickerData.q,
              lastUpdateTime: tickerData.E,
            };

            setTickers((prev) => ({
              ...prev,
              [ticker.symbol]: ticker,
            }));
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onerror = () => {
        // Убираем лог ошибки, так как это нормально при разрывах соединения
        if (!isMounted) return;
        setIsConnected(false);
      };

      ws.onclose = () => {
        if (!isMounted) return;
        console.log('WebSocket Disconnected - reconnecting in 3s...');
        setIsConnected(false);

        // Автоматическое переподключение через 3 секунды
        reconnectTimeoutRef.current = setTimeout(() => {
          if (isMounted) {
            connect();
          }
        }, 3000);
      };
    };

    connect();

    return () => {
      isMounted = false;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return { tickers, isConnected, symbols: TOP_SYMBOLS };
}
