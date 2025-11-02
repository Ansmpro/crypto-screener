export interface SpotTicker {
  symbol: string;
  price: string;
  priceChange: string;
  priceChangePercent: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
  openPrice: string;
  lastUpdateTime: number;
}

export interface FuturesTicker {
  symbol: string;
  price: string;
  priceChange: string;
  priceChangePercent: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
  openPrice: string;
  lastUpdateTime: number;
  fundingRate?: string;
  markPrice?: string;
  openInterest?: string;
}

export type MarketType = 'screener' | 'spot' | 'futures';
