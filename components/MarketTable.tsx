'use client';

import { useState, useMemo, useEffect } from 'react';
import { SpotTicker, FuturesTicker } from '@/types/market';
import { ColumnConfig } from '@/types/columns';
import ColumnSettings from './ColumnSettings';

interface MarketTableProps {
  tickers: (SpotTicker | FuturesTicker)[];
  type: 'spot' | 'futures';
  isLoading: boolean;
  columns: ColumnConfig[];
  onColumnsChange: (columns: ColumnConfig[]) => void;
}

type SortOrder = 'asc' | 'desc';

export default function MarketTable({
  tickers,
  type,
  isLoading,
  columns,
  onColumnsChange,
}: MarketTableProps) {
  const [sortKey, setSortKey] = useState<string>('volume');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [searchQuery, setSearchQuery] = useState('');

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
  };

  const sortedAndFilteredTickers = useMemo(() => {
    let filtered = tickers;

    // Поиск
    if (searchQuery) {
      filtered = filtered.filter((ticker) =>
        ticker.symbol.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Сортировка
    const sorted = [...filtered].sort((a, b) => {
      let aVal: number | string = 0;
      let bVal: number | string = 0;

      switch (sortKey) {
        case 'symbol':
          return sortOrder === 'asc'
            ? a.symbol.localeCompare(b.symbol)
            : b.symbol.localeCompare(a.symbol);
        case 'price':
          aVal = parseFloat(a.price);
          bVal = parseFloat(b.price);
          break;
        case 'change':
          aVal = parseFloat(a.priceChangePercent);
          bVal = parseFloat(b.priceChangePercent);
          break;
        case 'volume':
          aVal = parseFloat(a.quoteVolume);
          bVal = parseFloat(b.quoteVolume);
          break;
        case 'high':
          aVal = parseFloat(a.highPrice);
          bVal = parseFloat(b.highPrice);
          break;
        case 'low':
          aVal = parseFloat(a.lowPrice);
          bVal = parseFloat(b.lowPrice);
          break;
        case 'openPrice':
          aVal = parseFloat(a.openPrice);
          bVal = parseFloat(b.openPrice);
          break;
        case 'priceChange':
          aVal = parseFloat(a.priceChange);
          bVal = parseFloat(b.priceChange);
          break;
        case 'openInterest':
          aVal = parseFloat((a as FuturesTicker).openInterest || '0');
          bVal = parseFloat((b as FuturesTicker).openInterest || '0');
          break;
      }

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return 0;
    });

    return sorted;
  }, [tickers, sortKey, sortOrder, searchQuery]);

  const SortIcon = ({ column }: { column: string }) => {
    if (sortKey !== column) return <span className="text-slate-600">⇅</span>;
    return sortOrder === 'asc' ? (
      <span className="text-blue-400">↑</span>
    ) : (
      <span className="text-blue-400">↓</span>
    );
  };

  const renderCell = (ticker: SpotTicker | FuturesTicker, columnKey: string) => {
    const priceChange = parseFloat(ticker.priceChangePercent);
    const isPositive = priceChange >= 0;

    switch (columnKey) {
      case 'symbol':
        return (
          <td key={columnKey} className="px-4 py-3">
            <div className="font-semibold text-white">{ticker.symbol}</div>
          </td>
        );

      case 'price':
        return (
          <td key={columnKey} className="px-4 py-3 text-right text-white font-mono">
            ${parseFloat(ticker.price).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 8,
            })}
          </td>
        );

      case 'change':
        return (
          <td key={columnKey} className="px-4 py-3 text-right">
            <span
              className={`font-semibold ${
                isPositive ? 'text-green-400' : 'text-red-400'
              }`}
            >
              {isPositive ? '+' : ''}
              {priceChange.toFixed(2)}%
            </span>
          </td>
        );

      case 'high':
        return (
          <td key={columnKey} className="px-4 py-3 text-right text-slate-300 font-mono">
            ${parseFloat(ticker.highPrice).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 8,
            })}
          </td>
        );

      case 'low':
        return (
          <td key={columnKey} className="px-4 py-3 text-right text-slate-300 font-mono">
            ${parseFloat(ticker.lowPrice).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 8,
            })}
          </td>
        );

      case 'volume':
        return (
          <td key={columnKey} className="px-4 py-3 text-right text-slate-300 font-mono">
            ${parseFloat(ticker.quoteVolume).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </td>
        );

      case 'openPrice':
        return (
          <td key={columnKey} className="px-4 py-3 text-right text-slate-300 font-mono">
            ${parseFloat(ticker.openPrice).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 8,
            })}
          </td>
        );

      case 'priceChange':
        const priceChangeValue = parseFloat(ticker.priceChange);
        const isPriceChangePositive = priceChangeValue >= 0;
        return (
          <td key={columnKey} className="px-4 py-3 text-right">
            <span
              className={`font-semibold ${
                isPriceChangePositive ? 'text-green-400' : 'text-red-400'
              }`}
            >
              {isPriceChangePositive ? '+' : ''}
              ${priceChangeValue.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 6,
              })}
            </span>
          </td>
        );

      case 'openInterest':
        const openInterest = parseFloat((ticker as FuturesTicker).openInterest || '0');
        return (
          <td key={columnKey} className="px-4 py-3 text-right text-slate-300 font-mono">
            {openInterest.toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            })}
          </td>
        );

      default:
        return <td key={columnKey} className="px-4 py-3">-</td>;
    }
  };

  const enabledColumns = columns.filter((col) => col.enabled);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Загрузка данных...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Поиск и настройки */}
      <div className="flex items-center gap-4">
        <input
          type="text"
          placeholder="Поиск монеты (например: BTC, ETH)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
        />
        <div className="text-sm text-slate-400">
          {sortedAndFilteredTickers.length} монет
        </div>
        <ColumnSettings columns={columns} onColumnsChange={onColumnsChange} />
      </div>

      {/* Таблица */}
      <div className="overflow-x-auto rounded-lg border border-slate-700">
        <table className="w-full text-sm">
          <thead className="bg-slate-800/50 border-b border-slate-700">
            <tr>
              {enabledColumns.map((column) => (
                <th
                  key={column.key}
                  className={`px-4 py-3 ${
                    column.key === 'symbol' ? 'text-left' : 'text-right'
                  }`}
                >
                  {column.sortable ? (
                    <button
                      onClick={() => handleSort(column.key)}
                      className={`flex items-center gap-1 hover:text-blue-400 transition-colors ${
                        column.key === 'symbol' ? '' : 'ml-auto'
                      }`}
                    >
                      <span>{column.label}</span>
                      <SortIcon column={column.key} />
                    </button>
                  ) : (
                    <span>{column.label}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedAndFilteredTickers.map((ticker) => (
              <tr
                key={ticker.symbol}
                className="border-b border-slate-800 hover:bg-slate-800/30 transition-colors"
              >
                {enabledColumns.map((column) => renderCell(ticker, column.key))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
