'use client';

import { useState } from 'react';
import { ColumnConfig } from '@/types/columns';

interface ColumnSettingsProps {
  columns: ColumnConfig[];
  onColumnsChange: (columns: ColumnConfig[]) => void;
}

export default function ColumnSettings({ columns, onColumnsChange }: ColumnSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleColumn = (key: string) => {
    const updatedColumns = columns.map((col) =>
      col.key === key ? { ...col, enabled: !col.enabled } : col
    );
    onColumnsChange(updatedColumns);
  };

  const enabledCount = columns.filter((col) => col.enabled).length;

  return (
    <div className="relative">
      {/* Кнопка настроек */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
          />
        </svg>
        <span>Настройка колонок</span>
        <span className="text-xs bg-slate-600 px-2 py-0.5 rounded">
          {enabledCount}/{columns.length}
        </span>
      </button>

      {/* Выпадающее меню */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <div className="absolute right-0 mt-2 w-80 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-20">
            <div className="p-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-white font-semibold">
                  Отображаемые колонки
                </h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto">
                {columns.map((column) => (
                  <label
                    key={column.key}
                    className="flex items-start gap-3 p-2 hover:bg-slate-700/50 rounded cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={column.enabled}
                      onChange={() => toggleColumn(column.key)}
                      className="mt-1 w-4 h-4 rounded border-slate-600 bg-slate-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-800"
                    />
                    <div className="flex-1">
                      <div className="text-white font-medium">
                        {column.label}
                      </div>
                      {column.description && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          {column.description}
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-slate-700">
                <button
                  onClick={() => {
                    const allEnabled = columns.map((col) => ({
                      ...col,
                      enabled: true,
                    }));
                    onColumnsChange(allEnabled);
                  }}
                  className="w-full px-3 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
                >
                  Включить все
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
