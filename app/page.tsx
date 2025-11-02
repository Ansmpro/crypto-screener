'use client';

import { useBinanceWebSocket } from '@/hooks/useBinanceWebSocket';
import TickerCard from '@/components/TickerCard';
import Layout from '@/components/Layout';

export default function Home() {
  const { tickers, isConnected, symbols } = useBinanceWebSocket();

  return (
    <Layout isConnected={isConnected}>
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white mb-2">
            Топ 9 криптовалют
          </h2>
          <p className="text-sm text-slate-400">
            Популярные торговые пары с real-time обновлениями
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {symbols.map((symbol) => {
            const ticker = tickers[symbol];

            if (!ticker) {
              return (
                <div
                  key={symbol}
                  className="bg-slate-800 rounded-lg p-4 border border-slate-700 animate-pulse"
                >
                  <div className="h-6 bg-slate-700 rounded w-24 mb-3" />
                  <div className="h-8 bg-slate-700 rounded w-32 mb-2" />
                  <div className="h-4 bg-slate-700 rounded w-20" />
                </div>
              );
            }

            return <TickerCard key={symbol} ticker={ticker} />;
          })}
        </div>

        {/* Info Section */}
        <div className="mt-8 text-center text-slate-500 text-sm">
          <p>
            Данные обновляются в реальном времени с Binance через WebSocket
          </p>
        </div>
      </div>
    </Layout>
  );
}
