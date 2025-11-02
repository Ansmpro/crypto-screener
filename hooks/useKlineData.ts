'use client';

import { useEffect, useState } from 'react';

interface KlineData {
  time: number;
  price: number;
}

interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export function useKlineData(symbol: string) {
  const [data, setData] = useState<KlineData[]>([]);
  const [candleData, setCandleData] = useState<CandleData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchKlineData = async () => {
      try {
        // Получаем данные за последние 24 часа с интервалом 15 минут
        const response = await fetch(
          `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=15m&limit=96`
        );
        const klines = await response.json();

        if (Array.isArray(klines)) {
          // Для линейного графика (старый формат)
          const lineData = klines.map((kline: any) => ({
            time: kline[0],
            price: parseFloat(kline[4]), // Цена закрытия
          }));

          // Для свечного графика (новый формат)
          const ohlcData = klines.map((kline: any) => ({
            time: kline[0],
            open: parseFloat(kline[1]),
            high: parseFloat(kline[2]),
            low: parseFloat(kline[3]),
            close: parseFloat(kline[4]),
          }));

          setData(lineData);
          setCandleData(ohlcData);
        }
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching kline data:', error);
        setIsLoading(false);
      }
    };

    if (symbol) {
      fetchKlineData();
    }
  }, [symbol]);

  return { data, candleData, isLoading };
}
