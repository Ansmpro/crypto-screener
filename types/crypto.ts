export interface CryptoTicker {
  symbol: string;
  price: string;
  priceChangePercent: string;
  volume: string;
  lastUpdateTime: number;
}

export interface TickerData {
  [symbol: string]: CryptoTicker;
}
