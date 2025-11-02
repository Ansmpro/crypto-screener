'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface LayoutProps {
  children: React.ReactNode;
  isConnected?: boolean;
}

export default function Layout({ children, isConnected = false }: LayoutProps) {
  const pathname = usePathname();

  const isActive = (path: string) => {
    return pathname === path;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-800/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <Link href="/">
                <h1 className="text-2xl font-bold text-white hover:text-blue-400 transition-colors cursor-pointer">
                  Crypto Screener MVP
                </h1>
              </Link>
              <p className="text-sm text-slate-400">
                Real-time cryptocurrency market data
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`}
              />
              <span className="text-sm text-slate-400">
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex gap-2 mt-4">
            <Link
              href="/"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Скринер
            </Link>
            <Link
              href="/dashboard"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/dashboard')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/btc"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/btc')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              BTC
            </Link>
            <Link
              href="/spread"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/spread')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Spread
            </Link>
            <Link
              href="/spot"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/spot')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Спот
            </Link>
            <Link
              href="/futures"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/futures')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Фьючерсы
            </Link>
            <Link
              href="/custom"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/custom')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Custom
            </Link>
            <Link
              href="/test"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/test')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Тест
            </Link>
            <Link
              href="/terminal2"
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                isActive('/terminal2')
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Terminal2
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">{children}</main>

      {/* Footer */}
      <footer className="border-t border-slate-700 mt-12 py-6">
        <div className="container mx-auto px-4 text-center text-slate-500 text-sm">
          <p>MVP Crypto Screener - Next.js 15 + Binance API</p>
        </div>
      </footer>
    </div>
  );
}
