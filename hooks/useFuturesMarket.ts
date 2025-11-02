'use client';

import { useEffect, useState } from 'react';
import { FuturesTicker } from '@/types/market';

export function useFuturesMarket() {
  const [tickers, setTickers] = useState<FuturesTicker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let ws: WebSocket | null = null;

    // Получаем список всех фьючерсных тикеров через REST API
    const fetchInitialData = async () => {
      try {
        // Получаем данные о ценах
        const response = await fetch('https://fapi.binance.com/fapi/v1/ticker/24hr');
        const data = await response.json();

        // Проверяем на ошибку API (например, бан)
        if (data.code || !Array.isArray(data)) {
          console.error('Binance API error:', data);
          setIsLoading(false);
          // Подключаем WebSocket без начальных данных
          connectWebSocket();
          return;
        }

        const futuresPairs = data.map((ticker: any) => ({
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
          openInterest: '0', // Будет обновлено через fetchOpenInterest
        }));

        setTickers(futuresPairs);
        setIsLoading(false);

        // Получаем Open Interest только для топ-100 пар (по объему)
        // ВРЕМЕННО ОТКЛЮЧЕНО: чтобы избежать бана API
        // const topPairs = futuresPairs
        //   .sort((a, b) => parseFloat(b.quoteVolume) - parseFloat(a.quoteVolume))
        //   .slice(0, 100)
        //   .map(t => t.symbol);

        // fetchOpenInterest(topPairs);

        // Подключаем WebSocket для обновлений
        connectWebSocket();
      } catch (error) {
        console.error('Error fetching futures data:', error);
        setIsLoading(false);
      }
    };

    // Функция для получения Open Interest
    const fetchOpenInterest = async (symbols: string[]) => {
      try {
        // Получаем OI для каждого символа (батчами по 50)
        const batchSize = 50;
        const batches = [];

        for (let i = 0; i < symbols.length; i += batchSize) {
          batches.push(symbols.slice(i, i + batchSize));
        }

        for (const batch of batches) {
          const promises = batch.map(symbol =>
            fetch(`https://fapi.binance.com/fapi/v1/openInterest?symbol=${symbol}`)
              .then(res => res.json())
              .catch(() => ({ symbol, openInterest: '0' }))
          );

          const results = await Promise.all(promises);

          setTickers(prevTickers => {
            const updated = [...prevTickers];
            results.forEach(result => {
              const index = updated.findIndex(t => t.symbol === result.symbol);
              if (index !== -1 && result.openInterest) {
                updated[index] = {
                  ...updated[index],
                  openInterest: result.openInterest
                };
              }
            });
            return updated;
          });

          // Небольшая задержка между батчами
          if (batches.indexOf(batch) < batches.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }
      } catch (error) {
        console.error('Error fetching open interest:', error);
      }
    };

    const connectWebSocket = () => {
      ws = new WebSocket('wss://fstream.binance.com/ws/!ticker@arr');

      ws.onopen = () => {
        console.log('Futures WebSocket Connected');
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          setTickers((prevTickers) => {
            const updatedTickers = [...prevTickers];

            data.forEach((ticker: any) => {
              const index = updatedTickers.findIndex((t) => t.symbol === ticker.s);

              const newTicker: FuturesTicker = {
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
                // Preserve existing openInterest if already fetched
                openInterest: index !== -1 ? updatedTickers[index].openInterest : '0',
              };

              if (index !== -1) {
                updatedTickers[index] = newTicker;
              } else {
                updatedTickers.push(newTicker);
              }
            });

            return updatedTickers;
          });
        } catch (error) {
          console.error('Error parsing Futures WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('Futures WebSocket error:', error);
        setIsConnected(false);
      };

      ws.onclose = () => {
        console.log('Futures WebSocket Disconnected');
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
