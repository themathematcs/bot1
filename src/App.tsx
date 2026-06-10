import { useState } from 'react';
import { generateScraperPython, generateTelegramPython } from './lib/templates';
import { ScraperConfig, TelegramConfig } from './types';
import CodeBlock from './components/CodeBlock';
import TelegramPreview from './components/TelegramPreview';
import ScraperSimulator from './components/ScraperSimulator';
import { 
  Terminal, 
  Database, 
  Send, 
  Code2, 
  AlertTriangle, 
  Check, 
  RefreshCw, 
  ArrowRight,
  Info
} from 'lucide-react';

export default function App() {
  // Scraper initial parameters in React state
  const [scraperConfig, setScraperConfig] = useState<ScraperConfig>({
    targetUrl: 'https://example-shop.com/product-page',
    titleSelector: 'h1.product-title',
    priceSelector: 'span.current-price',
    statusSelector: 'span.inventory-status',
    dbName: 'tracker.db',
    mockHtml: '',
  });

  // Telegram initial parameters in React state
  const [telegramConfig, setTelegramConfig] = useState<TelegramConfig>({
    botToken: 'ENTER_YOUR_BOT_TOKEN',
    chatId: '@your_deals_channel',
    productTitle: 'UltraBook Pro 15-inch M3',
    dealPrice: '$899.99',
    affiliateLink: 'https://example.com/affiliate-ultrabook',
    includeUrgency: true,
  });

  // UI State Managers
  const [activeTab, setActiveTab] = useState<'scraper-code' | 'telegram-code' | 'scraper-sandbox' | 'telegram-preview'>('scraper-code');
  const [telegramTestStatus, setTelegramTestStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [telegramErrorText, setTelegramErrorText] = useState('');
  const [systemLogs, setSystemLogs] = useState<string[]>([]);

  // Function to sync active parsed details into Telegram deal fields
  const handleSyncScrapedDetails = (title: string, price: string) => {
    setTelegramConfig(prev => ({
      ...prev,
      productTitle: title,
      dealPrice: price,
    }));
    
    // Add toast log
    triggerSystemLog(`Synced scraped product metrics to Telegram template: "${title}" at ${price}`);
  };

  const triggerSystemLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setSystemLogs(prev => [`[${timestamp}] ${msg}`, ...prev.slice(0, 50)]);
  };

  // Live direct HTTP requests to Telegram API logic
  const handleTriggerLiveTelegramTest = async () => {
    if (telegramConfig.botToken === 'ENTER_YOUR_BOT_TOKEN' || !telegramConfig.botToken.trim()) {
      setTelegramTestStatus('error');
      setTelegramErrorText('Missing valid Telegram Bot Token. Create one via @BotFather before testing.');
      triggerSystemLog('ERROR: Telegram message broadcast canceled. Missing bot token credentials.');
      return;
    }

    setTelegramTestStatus('sending');
    setTelegramErrorText('');
    triggerSystemLog(`Initiating raw direct POST request targeting Telegram bot...`);

    // Build markdown message payload conforming exactly to python template structure
    const urgencyHeader = telegramConfig.includeUrgency ? "🔥 COMPETING DEAL ALERT! 🔥" : "📢 NEW DEAL IS LIVE! 📢";
    const markdownContent = 
      `${urgencyHeader}\n\n` +
      `🎯 **${telegramConfig.productTitle}**\n\n` +
      `💵 **Exclusive Strike Price:** \`${telegramConfig.dealPrice}\`\n` +
      `⚡ *Limited quantities available at this price point!*\n\n` +
      `👉 [Buy Now & Claim Deal!](${telegramConfig.affiliateLink})`;

    try {
      const response = await fetch(`https://api.telegram.org/bot${telegramConfig.botToken}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: telegramConfig.chatId,
          text: markdownContent,
          parse_mode: 'Markdown',
          disable_web_page_preview: false,
        }),
      });

      const resData = await response.json();

      if (response.ok && resData.ok) {
        setTelegramTestStatus('success');
        triggerSystemLog(`SUCCESS: Message posted cleanly to Telegram channel/group! (Message ID: ${resData.result.message_id})`);
        
        setTimeout(() => {
          setTelegramTestStatus('idle');
        }, 5000);
      } else {
        setTelegramTestStatus('error');
        const errDetail = resData.description || `HTTP Status Code ${response.status}`;
        setTelegramErrorText(errDetail);
        triggerSystemLog(`FAILURE: Telegram API rejected request. Detail: "${errDetail}"`);
      }
    } catch (err: any) {
      setTelegramTestStatus('error');
      setTelegramErrorText(err.message || 'Network connection timeout.');
      triggerSystemLog(`CONNECTION ERROR: Failed to resolve Telegram endpoint: ${err.message}`);
    }
  };

  // Combined script outputs
  const pythonScraperCode = generateScraperPython(scraperConfig);
  const pythonTelegramCode = generateTelegramPython(telegramConfig);

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-gray-300 antialiased font-sans flex flex-col selection:bg-emerald-500/30 selection:text-emerald-300">
      
      {/* Dynamic Navigation/Control Header */}
      <header className="border-b border-white/10 bg-[#0F0F11] sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-none bg-emerald-500 text-black border border-emerald-400">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
                SCRAPER &amp; TELEGRAM BOT SANDBOX
                <span className="text-[9px] tracking-widest uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-none font-mono">
                  LIVE
                </span>
              </h1>
              <p className="text-[11px] font-mono text-gray-500 uppercase tracking-tight">Configure selectors, simulate scrapes, and download instantly.</p>
            </div>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px] text-gray-400 bg-[#0D0D0F] px-4 py-1.5 rounded-none border border-white/10">
            <span className="w-2 h-2 rounded-none bg-emerald-500 animate-pulse"></span>
            <span className="uppercase tracking-widest">SYSTEM: ACTIVE [UTC]</span>
          </div>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT SECTION: Parameters configuration form (4 Cols) */}
          <section id="config-side-panel" className="lg:col-span-4 space-y-6">
            
            {/* Scraper Configuration Card */}
            <div className="border border-white/10 bg-[#0D0D0F] rounded-none p-5 shadow-lg relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#10b981]"></div>
              <div className="flex items-center gap-2 mb-4">
                <Database className="w-4.5 h-4.5 text-emerald-400" />
                <h2 className="text-[11px] font-mono text-emerald-500 uppercase tracking-[0.2em] font-bold">Scraper Configuration</h2>
              </div>

              <div className="space-y-4 text-xs font-mono">
                {/* Target url */}
                <div className="space-y-1">
                  <label htmlFor="scraper-target-url" className="text-gray-300 font-semibold flex items-center justify-between uppercase tracking-wide">
                    Target Scrape URL
                    <span className="text-[9px] text-gray-500">TARGET_URL</span>
                  </label>
                  <input
                    id="scraper-target-url"
                    type="url"
                    value={scraperConfig.targetUrl}
                    onChange={(e) => setScraperConfig(prev => ({ ...prev, targetUrl: e.target.value }))}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                    placeholder="https://example-shop.com/product-page"
                  />
                </div>

                {/* DB Name */}
                <div className="space-y-1">
                  <label htmlFor="scraper-db-name" className="text-gray-300 font-semibold flex items-center justify-between uppercase tracking-wide">
                    Local SQLite Filename
                    <span className="text-[9px] text-gray-500">DATABASE_NAME</span>
                  </label>
                  <input
                    id="scraper-db-name"
                    type="text"
                    value={scraperConfig.dbName}
                    onChange={(e) => setScraperConfig(prev => ({ ...prev, dbName: e.target.value }))}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                    placeholder="tracker.db"
                  />
                </div>

                <div className="pt-3 border-t border-white/10 pb-1">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest block mb-2.5">
                    BeautifulSoup HTML CSS Selectors
                  </span>
                  
                  {/* Title Selector */}
                  <div className="space-y-1 mb-3">
                    <label htmlFor="scraper-title-selector" className="text-gray-400 flex items-center justify-between uppercase tracking-wide">
                      <span>Product Title Selector</span>
                      <span className="text-[9px] text-gray-600">SELECTOR_TITLE</span>
                    </label>
                    <input
                      id="scraper-title-selector"
                      type="text"
                      value={scraperConfig.titleSelector}
                      onChange={(e) => setScraperConfig(prev => ({ ...prev, titleSelector: e.target.value }))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-2.5 py-1.5 text-white text-[11px] focus:outline-none focus:border-emerald-500"
                      placeholder="h1.product-title"
                    />
                  </div>

                  {/* Price Selector */}
                  <div className="space-y-1 mb-3">
                    <label htmlFor="scraper-price-selector" className="text-gray-400 flex items-center justify-between uppercase tracking-wide">
                      <span>Current Price Selector</span>
                      <span className="text-[9px] text-gray-600">SELECTOR_PRICE</span>
                    </label>
                    <input
                      id="scraper-price-selector"
                      type="text"
                      value={scraperConfig.priceSelector}
                      onChange={(e) => setScraperConfig(prev => ({ ...prev, priceSelector: e.target.value }))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-2.5 py-1.5 text-white text-[11px] focus:outline-none focus:border-emerald-500"
                      placeholder="span.current-price"
                    />
                  </div>

                  {/* Status Selector */}
                  <div className="space-y-1">
                    <label htmlFor="scraper-status-selector" className="text-gray-400 flex items-center justify-between uppercase tracking-wide">
                      <span>Stock Status Selector</span>
                      <span className="text-[9px] text-gray-600">SELECTOR_STATUS</span>
                    </label>
                    <input
                      id="scraper-status-selector"
                      type="text"
                      value={scraperConfig.statusSelector}
                      onChange={(e) => setScraperConfig(prev => ({ ...prev, statusSelector: e.target.value }))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-2.5 py-1.5 text-white text-[11px] focus:outline-none focus:border-emerald-500"
                      placeholder="span.inventory-status"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Telegram Channel Posting Configuration Card */}
            <div className="border border-white/10 bg-[#0D0D0F] rounded-none p-5 shadow-lg relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-[#38bdf8]"></div>
              
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-sky-400" />
                  <h2 className="text-[11px] font-mono text-sky-400 uppercase tracking-[0.2em] font-bold">Telegram Channel</h2>
                </div>
                
                {/* Sync scrap detail controls inside e-commerce state wrapper */}
                <button
                  type="button"
                  onClick={() => handleSyncScrapedDetails('UltraBook Pro 15-inch M3', '$899.99')}
                  title="Force copy output details from current active product state"
                  className="p-1 px-2.5 rounded-none bg-[#0A0A0B] hover:bg-white/5 text-[9px] font-mono uppercase tracking-wider border border-white/10 text-sky-400 font-semibold cursor-pointer flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3 hover:rotate-180 transition-all duration-300" />
                  Sync Parsed
                </button>
              </div>

              <div className="space-y-4 text-xs font-mono">
                {/* Telegram Bot Token */}
                <div className="space-y-1">
                  <label htmlFor="telegram-bot-token" className="text-gray-300 font-semibold flex items-center justify-between uppercase tracking-wide">
                    Bot Access Token
                    <span className="text-[9px] text-gray-500">TELEGRAM_BOT_TOKEN</span>
                  </label>
                  <input
                    id="telegram-bot-token"
                    type="password"
                    value={telegramConfig.botToken}
                    onChange={(e) => setTelegramConfig(prev => ({ ...prev, botToken: e.target.value }))}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    placeholder="ENTER_YOUR_BOT_TOKEN"
                  />
                  <p className="text-[9px] text-gray-500 leading-normal uppercase">Generate securely via direct developer chat with @BotFather</p>
                </div>

                {/* Telegram Chat ID */}
                <div className="space-y-1">
                  <label htmlFor="telegram-chat-id" className="text-gray-300 font-semibold flex items-center justify-between uppercase tracking-wide">
                    Channel Destination ID
                    <span className="text-[9px] text-gray-500">TELEGRAM_CHAT_ID</span>
                  </label>
                  <input
                    id="telegram-chat-id"
                    type="text"
                    value={telegramConfig.chatId}
                    onChange={(e) => setTelegramConfig(prev => ({ ...prev, chatId: e.target.value }))}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    placeholder="@my_channel_username"
                  />
                  <p className="text-[9px] text-gray-500 leading-normal uppercase">Channel @username or numeric chat identifier</p>
                </div>

                <div className="pt-2 border-t border-white/10 pb-1">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest block mb-2.5">
                    Affiliate Message Content
                  </span>
                  
                  {/* Product Title */}
                  <div className="space-y-1 mb-3">
                    <label htmlFor="telegram-product-title" className="text-gray-400 flex items-center justify-between uppercase tracking-wide">
                      <span>Product Title</span>
                      <span className="text-[9px] text-gray-600">PRODUCT_TITLE</span>
                    </label>
                    <input
                      id="telegram-product-title"
                      type="text"
                      value={telegramConfig.productTitle}
                      onChange={(e) => setTelegramConfig(prev => ({ ...prev, productTitle: e.target.value }))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-2.5 py-1.5 text-white focus:outline-none focus:border-sky-500"
                      placeholder="UltraBook Pro"
                    />
                  </div>

                  {/* Deal price */}
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="space-y-1">
                      <label htmlFor="telegram-deal-price" className="text-gray-400 flex items-center justify-between uppercase tracking-wide">
                        <span>Sale Price</span>
                        <span className="text-[9px] text-gray-600">DEAL_PRICE</span>
                      </label>
                      <input
                        id="telegram-deal-price"
                        type="text"
                        value={telegramConfig.dealPrice}
                        onChange={(e) => setTelegramConfig(prev => ({ ...prev, dealPrice: e.target.value }))}
                        className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-2.5 py-1.5 text-white focus:outline-none focus:border-sky-500"
                        placeholder="$899.99"
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="text-gray-400 flex items-center justify-between mb-1.5 select-none font-semibold uppercase tracking-wide">
                        Urgency Tag
                      </span>
                      <button
                        type="button"
                        onClick={() => setTelegramConfig(prev => ({ ...prev, includeUrgency: !prev.includeUrgency }))}
                        className={`w-full py-1.5 text-[10px] font-bold uppercase font-mono tracking-widest rounded-none border transition-all cursor-pointer ${
                          telegramConfig.includeUrgency 
                            ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' 
                            : 'bg-[#0A0A0B] text-gray-500 border-white/10'
                        }`}
                        id="btn-toggle-urgency"
                      >
                        {telegramConfig.includeUrgency ? '🔥 Urgent Alert' : '📢 Standard'}
                      </button>
                    </div>
                  </div>

                  {/* Affiliate connection Link */}
                  <div className="space-y-1">
                    <label htmlFor="telegram-affiliate-link" className="text-gray-400 flex items-center justify-between uppercase tracking-wide">
                      <span>CTA Affiliate Link</span>
                      <span className="text-[9px] text-gray-600">AFFILIATE_LINK</span>
                    </label>
                    <input
                      id="telegram-affiliate-link"
                      type="url"
                      value={telegramConfig.affiliateLink}
                      onChange={(e) => setTelegramConfig(prev => ({ ...prev, affiliateLink: e.target.value }))}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-none px-2.5 py-1.5 text-white focus:outline-none focus:border-sky-500"
                      placeholder="https://example.com/affiliate"
                    />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Realtime system logs preview wrapper */}
            {systemLogs.length > 0 && (
              <div className="border border-white/10 bg-[#0A0A0B] rounded-none p-4 overflow-hidden shadow-md">
                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5 font-mono">
                  <Terminal className="w-3.5 h-3.5 text-gray-500" />
                  System Activity Log
                </h4>
                <div className="max-h-[110px] overflow-y-auto space-y-1.5 font-mono text-[10px] leading-relaxed text-gray-400 custom-scrollbar">
                  {systemLogs.map((log, i) => (
                    <div key={i} className="border-b border-white/5 pb-1 break-words">
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* RIGHT SECTION: Dynamic tab views (8 Cols) */}
          <section id="results-workspace" className="lg:col-span-8 space-y-6">
            
            {/* Tab selector buttons */}
            <div className="flex border-b border-white/10 bg-[#0F0F11]/40 p-1.5 gap-1.5 select-none font-mono">
              <button
                onClick={() => setActiveTab('scraper-code')}
                className={`flex-1 py-2 px-3 rounded-none text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'scraper-code'
                    ? 'bg-[#10b981]/10 border border-[#10b981]/30 text-emerald-400'
                    : 'text-gray-400 hover:bg-[#0D0D0F]/70 hover:text-white border border-transparent'
                }`}
                id="tab-btn-scraper-code"
              >
                <Code2 className="w-4 h-4" />
                <span>1. Scraper Script</span>
              </button>
              
              <button
                onClick={() => setActiveTab('telegram-code')}
                className={`flex-1 py-2 px-3 rounded-none text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'telegram-code'
                    ? 'bg-[#38bdf8]/10 border border-[#38bdf8]/30 text-sky-400'
                    : 'text-gray-400 hover:bg-[#0D0D0F]/70 hover:text-white border border-transparent'
                }`}
                id="tab-btn-telegram-code"
              >
                <Code2 className="w-4 h-4" />
                <span>2. Poster Script</span>
              </button>

              <button
                onClick={() => setActiveTab('scraper-sandbox')}
                className={`flex-1 py-2 px-3 rounded-none text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'scraper-sandbox'
                    ? 'bg-[#10b981]/15 border border-[#10b981]/40 text-emerald-350'
                    : 'text-gray-400 hover:bg-[#0D0D0F]/70 hover:text-white border border-transparent'
                }`}
                id="tab-btn-scraper-sandbox"
              >
                <Database className="w-4 h-4" />
                <span>Sandbox Test</span>
              </button>

              <button
                onClick={() => setActiveTab('telegram-preview')}
                className={`flex-1 py-2 px-3 rounded-none text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'telegram-preview'
                    ? 'bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-sky-350'
                    : 'text-gray-400 hover:bg-[#0D0D0F]/70 hover:text-white border border-transparent'
                }`}
                id="tab-btn-telegram-preview"
              >
                <Send className="w-4 h-4" />
                <span>Channel Preview</span>
              </button>
            </div>

            {/* Content pane render based on active tab state */}
            <div className="min-h-[460px]" id="active-tab-content-pane">
              {activeTab === 'scraper-code' && (
                <div className="space-y-4 animate-fade-in font-mono">
                  <div className="flex items-start gap-3 p-4 bg-[#0D0D0F] border border-white/10 text-xs leading-normal rounded-none">
                    <Info className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <p className="text-gray-400">
                      The dynamic code block below is generated from your active configuration targets. 
                      It handles requesting raw HTML bypassing security banners, parses metrics using structured CSS tags, and connects 
                      to a file-based sqlite3 storage index tracking sequential price drop indicators.
                    </p>
                  </div>
                  <CodeBlock code={pythonScraperCode} filename="scraper.py" />
                </div>
              )}

              {activeTab === 'telegram-code' && (
                <div className="space-y-4 animate-fade-in font-mono">
                  <div className="flex items-start gap-3 p-4 bg-[#0D0D0F] border border-white/10 text-xs leading-normal rounded-none">
                    <Info className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
                    <p className="text-gray-400">
                      This script fires high-conversion promotional material down directly to any channel on Telegram using raw 
                      JSON API requests. Constructed in standard Markdown blocks, it handles network exceptions and triggers a clean visual printout.
                    </p>
                  </div>
                  <CodeBlock code={pythonTelegramCode} filename="telegram_deal_poster.py" />
                </div>
              )}

              {activeTab === 'scraper-sandbox' && (
                <div className="space-y-4 animate-fade-in">
                  <ScraperSimulator config={scraperConfig} onUpdateScrapedDetails={handleSyncScrapedDetails} />
                </div>
              )}

              {activeTab === 'telegram-preview' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fade-in items-start">
                  
                  {/* Telegram client mock */}
                  <div className="md:col-span-7 h-full">
                    <TelegramPreview config={telegramConfig} />
                  </div>

                  {/* API Fire triggers panel */}
                  <div id="telegram-api-sandbox-actions" className="md:col-span-5 border border-white/10 p-5 rounded-none bg-[#0D0D0F] space-y-4 font-mono">
                    <div className="border-b border-white/10 pb-3 flex items-center justify-between">
                      <h3 className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wide">
                        <Send className="w-4 h-4 text-sky-450" />
                        TELEGRAM API TESTER
                      </h3>
                      <span className="text-[9px] font-mono p-1 bg-[#0A0A0B] rounded-none border border-white/10 text-gray-500 uppercase">
                        Direct POST
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-400 leading-normal uppercase">
                      Wired directly to the Telegram bot API. If you have inputted a real bot token, it actually shoots the formatted message straight to your designated subscriber hub channel.
                    </p>

                    <button
                      onClick={handleTriggerLiveTelegramTest}
                      disabled={telegramTestStatus === 'sending'}
                      className={`w-full py-3 px-4 rounded-none font-bold text-[11px] uppercase tracking-wider select-none transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        telegramTestStatus === 'sending'
                          ? 'bg-[#0A0A0B] text-gray-500 cursor-not-allowed border border-transparent'
                          : 'bg-sky-500 hover:bg-sky-400 text-black border border-sky-300 active:scale-95 font-bold'
                      }`}
                      id="btn-telegram-fire-test"
                    >
                      {telegramTestStatus === 'sending' ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-gray-500" />
                          <span>Firing HTTP API request...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Shoot Live Telegram Test</span>
                        </>
                      )}
                    </button>

                    {/* Test alert status displays */}
                    {telegramTestStatus === 'success' && (
                      <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-none text-emerald-450 text-[11px] space-y-1 animate-fade-in" id="telegram-success-toast">
                        <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
                          <Check className="w-4 h-4" />
                          <span>REQUEST TRANSMITTED</span>
                        </div>
                        <p className="text-[10px] text-emerald-300/80 leading-normal uppercase">
                          The message has been successfully broadcast to the Telegram bot API. Review your channel to inspect the live results!
                        </p>
                      </div>
                    )}

                    {telegramTestStatus === 'error' && (
                      <div className="p-3 bg-red-950/40 border border-red-500/35 rounded-none text-red-400 text-[11px] space-y-1 animate-fade-in" id="telegram-error-toast">
                        <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
                          <AlertTriangle className="w-4 h-4" />
                          <span>CONNECTION ERROR</span>
                        </div>
                        <p className="text-[10px] text-red-305/80 leading-normal">
                          {telegramErrorText}
                        </p>
                      </div>
                    )}

                    {/* Guide helper */}
                    <div className="bg-[#0A0A0B]/70 border border-white/10 p-4 rounded-none text-[11px] space-y-2">
                      <h4 className="font-bold text-gray-300 uppercase tracking-widest text-[10px]">How to create a Bot:</h4>
                      <ol className="list-decimal list-inside space-y-1.5 text-gray-400 text-[11px] leading-relaxed uppercase">
                        <li>Message <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer" className="text-sky-400 underline hover:text-sky-305">@BotFather</a></li>
                        <li>Send <code className="bg-[#0A0A0B] border border-white/10 px-1 text-sky-300 lowercase">/newbot</code> and set parameters</li>
                        <li>Copy tokens generated to active panels</li>
                        <li>Set bot as <b>Administrator</b> inside channels</li>
                      </ol>
                    </div>

                  </div>
                </div>
              )}
            </div>
          </section>

        </div>
      </main>

      {/* Clean system footer */}
      <footer className="border-t border-white/10 bg-[#0F0F11] py-6 mt-16 select-none font-mono">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-gray-500">
          <div className="flex items-center gap-2">
            <span className="p-1 px-2.5 rounded-none bg-[#0A0A0B] font-bold border border-white/10 text-emerald-400 uppercase tracking-wider">Sandbox Engine v1.0.2</span>
            <span className="uppercase">Raw Python requests &amp; BeautifulSoup scrap configuration.</span>
          </div>
          <div className="flex items-center gap-3 uppercase text-[10px] tracking-wide">
            <span>Server: Cloud Run Node Host</span>
            <span className="text-gray-700">|</span>
            <span>Target Platform: Python 3.10+</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
