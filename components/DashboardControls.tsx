'use client';

interface DashboardControlsProps {
  sortField: string;
  onSortChange: (value: string) => void;
  interval: string;
  onIntervalChange: (value: string) => void;
  gridSize: number;
  onGridSizeChange: (value: number) => void;
}

export default function DashboardControls({
  sortField,
  onSortChange,
  interval,
  onIntervalChange,
  gridSize,
  onGridSizeChange,
}: DashboardControlsProps) {
  const sortOptions = [
    { value: 'priceChangePercent', label: 'Изменение за 24ч' },
    { value: 'volume', label: 'Объем' },
    { value: 'priceRange5m', label: 'Рендж за 5м' },
    { value: 'priceRange1h', label: 'Рендж за 1ч' },
  ];

  const intervalOptions = [
    { value: '1m', label: '1м' },
    { value: '5m', label: '5м' },
    { value: '15m', label: '15м' },
    { value: '1h', label: '1ч' },
    { value: '4h', label: '4ч' },
  ];

  const gridOptions = [
    { value: 9, label: '9 (3×3)' },
    { value: 16, label: '16 (4×4)' },
    { value: 25, label: '25 (5×5)' },
  ];

  return (
    <div className="flex flex-wrap gap-3 mb-6 items-center bg-slate-800/30 p-4 rounded-lg border border-slate-700">
      {/* Sort Field */}
      <div className="flex items-center gap-2">
        <label className="text-sm text-slate-400">Сортировка:</label>
        <select
          value={sortField}
          onChange={(e) => onSortChange(e.target.value)}
          className="bg-slate-800 text-white border border-slate-600 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-blue-500 hover:border-slate-500 transition-colors"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Interval */}
      <div className="flex items-center gap-2">
        <label className="text-sm text-slate-400">Интервал:</label>
        <select
          value={interval}
          onChange={(e) => onIntervalChange(e.target.value)}
          className="bg-slate-800 text-white border border-slate-600 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-blue-500 hover:border-slate-500 transition-colors"
        >
          {intervalOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Grid Size */}
      <div className="flex items-center gap-2">
        <label className="text-sm text-slate-400">Сетка:</label>
        <select
          value={gridSize}
          onChange={(e) => onGridSizeChange(Number(e.target.value))}
          className="bg-slate-800 text-white border border-slate-600 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-blue-500 hover:border-slate-500 transition-colors"
        >
          {gridOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Info */}
      <div className="ml-auto text-xs text-slate-500">
        Отображается {gridSize} монет
      </div>
    </div>
  );
}
