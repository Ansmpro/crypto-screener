'use client';

import { CryptoTicker } from '@/types/crypto';
import { useKlineData } from '@/hooks/useKlineData';
import CandlestickChart from './CandlestickChart';

interface TickerCardProps {
  ticker: CryptoTicker;
}

export default function TickerCard({ ticker }: TickerCardProps) {
  const priceChange = parseFloat(ticker.priceChangePercent);
  const isPositive = priceChange >= 0;
  const { candleData } = useKlineData(ticker.symbol);

  return (
    <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 hover:border-slate-600 transition-all">
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-lg font-bold text-white">
          {ticker.symbol.replace('USDT', '')}
        </h3>
        <span
          className={`text-sm font-semibold px-2 py-1 rounded ${
            isPositive
              ? 'bg-green-500/20 text-green-400'
              : 'bg-red-500/20 text-red-400'
          }`}
        >
          {isPositive ? '+' : ''}
          {priceChange.toFixed(2)}%
        </span>
      </div>

      <div className="space-y-2">
        <div>
          <p className="text-2xl font-bold text-white">
            ${parseFloat(ticker.price).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 6,
            })}
          </p>
          <p className="text-xs text-slate-400">USDT</p>
        </div>

        {/* Свечной график */}
        <div className="py-2 -mx-2">
          <CandlestickChart data={candleData} />
        </div>

        <div className="pt-2 border-t border-slate-700">
          <p className="text-xs text-slate-400">24h Volume</p>
          <p className="text-sm font-semibold text-slate-300">
            ${parseFloat(ticker.volume).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
