'use client';

import { useState, useEffect } from 'react';
import { useFuturesMarket } from '@/hooks/useFuturesMarket';
import MarketTable from '@/components/MarketTable';
import Layout from '@/components/Layout';
import { ColumnConfig, DEFAULT_FUTURES_COLUMNS } from '@/types/columns';

export default function FuturesPage() {
  const { tickers, isLoading, isConnected } = useFuturesMarket();

  const [columns, setColumns] = useState<ColumnConfig[]>(DEFAULT_FUTURES_COLUMNS);

  // Загрузка настроек из localStorage при монтировании
  useEffect(() => {
    const savedColumns = localStorage.getItem('futuresColumns');
    if (savedColumns) {
      try {
        setColumns(JSON.parse(savedColumns));
      } catch (e) {
        console.error('Error loading futures columns from localStorage', e);
      }
    }
  }, []);

  // Сохранение настроек в localStorage при изменении
  const handleColumnsChange = (newColumns: ColumnConfig[]) => {
    setColumns(newColumns);
    localStorage.setItem('futuresColumns', JSON.stringify(newColumns));
  };

  return (
    <Layout isConnected={isConnected}>
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white mb-2">
            Фьючерсный рынок Binance
          </h2>
          <p className="text-sm text-slate-400">
            Все торговые пары на фьючерсном рынке
          </p>
        </div>
        <MarketTable
          tickers={tickers}
          type="futures"
          isLoading={isLoading}
          columns={columns}
          onColumnsChange={handleColumnsChange}
        />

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
