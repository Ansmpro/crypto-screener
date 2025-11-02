'use client';

import { useState, useEffect } from 'react';
import { useSpotMarket } from '@/hooks/useSpotMarket';
import MarketTable from '@/components/MarketTable';
import Layout from '@/components/Layout';
import { ColumnConfig, DEFAULT_SPOT_COLUMNS } from '@/types/columns';

export default function SpotPage() {
  const { tickers, isLoading, isConnected } = useSpotMarket();

  const [columns, setColumns] = useState<ColumnConfig[]>(DEFAULT_SPOT_COLUMNS);

  // Загрузка настроек из localStorage при монтировании
  useEffect(() => {
    const savedColumns = localStorage.getItem('spotColumns');
    if (savedColumns) {
      try {
        setColumns(JSON.parse(savedColumns));
      } catch (e) {
        console.error('Error loading spot columns from localStorage', e);
      }
    }
  }, []);

  // Сохранение настроек в localStorage при изменении
  const handleColumnsChange = (newColumns: ColumnConfig[]) => {
    setColumns(newColumns);
    localStorage.setItem('spotColumns', JSON.stringify(newColumns));
  };

  return (
    <Layout isConnected={isConnected}>
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white mb-2">
            Спот рынок Binance
          </h2>
          <p className="text-sm text-slate-400">
            Все торговые пары USDT на спотовом рынке
          </p>
        </div>
        <MarketTable
          tickers={tickers}
          type="spot"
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
