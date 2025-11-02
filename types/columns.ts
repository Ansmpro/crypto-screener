export interface ColumnConfig {
  key: string;
  label: string;
  enabled: boolean;
  sortable: boolean;
  description?: string;
}

export const DEFAULT_SPOT_COLUMNS: ColumnConfig[] = [
  {
    key: 'symbol',
    label: 'Символ',
    enabled: true,
    sortable: true,
    description: 'Торговая пара',
  },
  {
    key: 'price',
    label: 'Цена',
    enabled: true,
    sortable: true,
    description: 'Текущая цена',
  },
  {
    key: 'change',
    label: 'Изменение 24ч',
    enabled: true,
    sortable: true,
    description: 'Изменение цены за 24 часа в процентах',
  },
  {
    key: 'high',
    label: 'Максимум 24ч',
    enabled: true,
    sortable: true,
    description: 'Максимальная цена за 24 часа',
  },
  {
    key: 'low',
    label: 'Минимум 24ч',
    enabled: true,
    sortable: true,
    description: 'Минимальная цена за 24 часа',
  },
  {
    key: 'volume',
    label: 'Объем 24ч (USDT)',
    enabled: true,
    sortable: true,
    description: 'Объем торгов за 24 часа в USDT',
  },
  {
    key: 'openPrice',
    label: 'Цена открытия',
    enabled: false,
    sortable: true,
    description: 'Цена на момент открытия 24ч периода',
  },
  {
    key: 'priceChange',
    label: 'Изменение (USDT)',
    enabled: false,
    sortable: true,
    description: 'Изменение цены в USDT',
  },
];

export const DEFAULT_FUTURES_COLUMNS: ColumnConfig[] = [
  {
    key: 'symbol',
    label: 'Символ',
    enabled: true,
    sortable: true,
    description: 'Торговая пара',
  },
  {
    key: 'price',
    label: 'Цена',
    enabled: true,
    sortable: true,
    description: 'Текущая цена',
  },
  {
    key: 'change',
    label: 'Изменение 24ч',
    enabled: true,
    sortable: true,
    description: 'Изменение цены за 24 часа в процентах',
  },
  {
    key: 'high',
    label: 'Максимум 24ч',
    enabled: true,
    sortable: true,
    description: 'Максимальная цена за 24 часа',
  },
  {
    key: 'low',
    label: 'Минимум 24ч',
    enabled: true,
    sortable: true,
    description: 'Минимальная цена за 24 часа',
  },
  {
    key: 'volume',
    label: 'Объем 24ч (USDT)',
    enabled: true,
    sortable: true,
    description: 'Объем торгов за 24 часа в USDT',
  },
  {
    key: 'openInterest',
    label: 'Открытый интерес',
    enabled: true,
    sortable: true,
    description: 'Общее количество открытых позиций (Open Interest)',
  },
  {
    key: 'openPrice',
    label: 'Цена открытия',
    enabled: false,
    sortable: true,
    description: 'Цена на момент открытия 24ч периода',
  },
  {
    key: 'priceChange',
    label: 'Изменение (USDT)',
    enabled: false,
    sortable: true,
    description: 'Изменение цены в USDT',
  },
];
