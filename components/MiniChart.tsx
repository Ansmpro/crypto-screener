'use client';

import { LineChart, Line, ResponsiveContainer } from 'recharts';

interface MiniChartProps {
  data: { time: number; price: number }[];
  isPositive: boolean;
}

export default function MiniChart({ data, isPositive }: MiniChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="h-16 flex items-center justify-center text-slate-600 text-xs">
        Загрузка...
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={64}>
      <LineChart data={data}>
        <Line
          type="monotone"
          dataKey="price"
          stroke={isPositive ? '#4ade80' : '#f87171'}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
