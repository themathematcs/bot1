export interface ScraperConfig {
  targetUrl: string;
  titleSelector: string;
  priceSelector: string;
  statusSelector: string;
  dbName: string;
  mockHtml: string;
}

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  productTitle: string;
  dealPrice: string;
  affiliateLink: string;
  includeUrgency: boolean;
}

export interface SimulationLog {
  timestamp: string;
  level: 'info' | 'success' | 'warning' | 'error' | 'alert';
  message: string;
}
