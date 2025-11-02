'use client';

import { useEffect, useState } from 'react';
import { SpotTicker } from '@/types/market';

export function useSpotMarket() {
  const [tickers, setTickers] = useState<SpotTicker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let ws: WebSocket | null = null;

    // Получаем список всех тикеров через REST API
    const fetchInitialData = async () => {
      try {
        const response = await fetch('https://api.binance.com/api/v3/ticker/24hr');
        const data = await response.json();

        // Фильтруем только USDT пары
        const usdtPairs = data
          .filter((ticker: any) => ticker.symbol.endsWith('USDT'))
          .map((ticker: any) => ({
            symbol: ticker.symbol,
            price: ticker.lastPrice,
            priceChange: ticker.priceChange,
            priceChangePercent: ticker.priceChangePercent,
            highPrice: ticker.highPrice,
            lowPrice: ticker.lowPrice,
            volume: ticker.volume,
            quoteVolume: ticker.quoteVolume,
            openPrice: ticker.openPrice,
            lastUpdateTime: ticker.closeTime,
          }));

        setTickers(usdtPairs);
        setIsLoading(false);

        // Подключаем WebSocket для обновлений
        connectWebSocket();
      } catch (error) {
        console.error('Error fetching initial data:', error);
        setIsLoading(false);
      }
    };

    const connectWebSocket = () => {
      ws = new WebSocket('wss://stream.binance.com:9443/ws/!ticker@arr');

      ws.onopen = () => {
        console.log('Spot WebSocket Connected');
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          setTickers((prevTickers) => {
            const updatedTickers = [...prevTickers];

            data.forEach((ticker: any) => {
              if (ticker.s.endsWith('USDT')) {
                const index = updatedTickers.findIndex((t) => t.symbol === ticker.s);

                const newTicker: SpotTicker = {
                  symbol: ticker.s,
                  price: ticker.c,
                  priceChange: ticker.p,
                  priceChangePercent: ticker.P,
                  highPrice: ticker.h,
                  lowPrice: ticker.l,
                  volume: ticker.v,
                  quoteVolume: ticker.q,
                  openPrice: ticker.o,
                  lastUpdateTime: ticker.E,
                };

                if (index !== -1) {
                  updatedTickers[index] = newTicker;
                } else {
                  updatedTickers.push(newTicker);
                }
              }
            });

            return updatedTickers;
          });
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('Spot WebSocket error:', error);
        setIsConnected(false);
      };

      ws.onclose = () => {
        console.log('Spot WebSocket Disconnected');
        setIsConnected(false);
      };
    };

    fetchInitialData();

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, []);

  return { tickers, isLoading, isConnected };
}
