import { useState, useEffect } from 'react';
import { Play, Database, Terminal, FileCode, CheckCircle2, RefreshCw, AlertTriangle, Sparkles } from 'lucide-react';
import { ScraperConfig, SimulationLog } from '../types';

interface ScraperSimulatorProps {
  config: ScraperConfig;
  onUpdateScrapedDetails: (title: string, price: string) => void;
}

interface DBRecord {
  url: string;
  title: string;
  lastPrice: number;
  status: string;
  updatedAt: string;
}

const DEFAULT_MOCK_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>SuperShop - Tech Deals</title>
</head>
<body>
  <div class="product-container" id="product-4091">
    <!-- E-Commerce Product Title Box -->
    <h1 class="product-title">UltraBook Pro 15-inch M3</h1>
    
    <!-- Item Price Layout -->
    <div class="price-section">
      <span class="original-price">$1,299.00</span>
      <span class="current-price">$899.99</span>
    </div>
    
    <!-- Inventory Availability Badge -->
    <span class="inventory-status text-green bg-light">In Stock (Ships Tomorrow)</span>
  </div>
</body>
</html>`;

export default function ScraperSimulator({ config, onUpdateScrapedDetails }: ScraperSimulatorProps) {
  const [mockHtml, setMockHtml] = useState(DEFAULT_MOCK_HTML);
  const [db, setDb] = useState<DBRecord[]>([]);
  const [logs, setLogs] = useState<SimulationLog[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [trackingBaseline, setTrackingBaseline] = useState<number | null>(950.00);

  // Set initial database
  useEffect(() => {
    resetDb();
  }, [config.dbName]);

  const resetDb = () => {
    setDb([
      {
        url: config.targetUrl,
        title: "UltraBook Pro 15-inch M3",
        lastPrice: trackingBaseline || 950.00,
        status: "In Stock (Ships Tomorrow)",
        updatedAt: new Date(Date.now() - 3600000 * 2).toLocaleTimeString(),
      }
    ]);
    setLogs([
      {
        timestamp: new Date().toLocaleTimeString(),
        level: 'info',
        message: `SQLite database '${config.dbName}' initialized with 1 history record.`
      }
    ]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const handleRunScrape = () => {
    setIsSimulating(true);
    clearLogs();

    const addLog = (message: string, level: 'info' | 'success' | 'warning' | 'error' | 'alert') => {
      setLogs(prev => [...prev, {
        timestamp: new Date().toLocaleTimeString(),
        level,
        message
      }]);
    };

    // Sequential simulation lines
    setTimeout(() => {
      addLog(`Connecting to local SQLite database: '${config.dbName}'...`, 'info');
    }, 150);

    setTimeout(() => {
      addLog(`Sending fetch request to target URL: '${config.targetUrl}'`, 'info');
      addLog(`Emulating header Agent: "Mozilla/5.0 ... Chrome/120.0.0.0"`, 'info');
    }, 500);

    setTimeout(() => {
      addLog(`Success! Server answered. Status: 200 OK | Payload: ${Math.round(mockHtml.length / 1024)} KB`, 'success');
      addLog(`Initializing BeautifulSoup HTML parser...`, 'info');
    }, 1000);

    setTimeout(() => {
      try {
        const domParser = new DOMParser();
        const doc = domParser.parseFromString(mockHtml, 'text/html');

        // Apply selectors live
        const titleElem = doc.querySelector(config.titleSelector);
        const priceElem = doc.querySelector(config.priceSelector);
        const statusElem = doc.querySelector(config.statusSelector);

        const titleText = titleElem ? titleElem.textContent?.trim() || '' : '';
        const priceText = priceElem ? priceElem.textContent?.trim() || '' : '';
        const statusText = statusElem ? statusElem.textContent?.trim() || '' : '';

        addLog(`CSS Query: '${config.titleSelector}' -> ${titleText ? `Found ("${titleText}")` : 'Failed (Not found)'}`, titleText ? 'success' : 'warning');
        addLog(`CSS Query: '${config.priceSelector}' -> ${priceText ? `Found ("${priceText}")` : 'Failed (Not found)'}`, priceText ? 'success' : 'warning');
        addLog(`CSS Query: '${config.statusSelector}' -> ${statusText ? `Found ("${statusText}")` : 'Failed (Not found)'}`, statusText ? 'success' : 'warning');

        if (!titleElem || !priceElem) {
          addLog(`Extraction failed. Critical elements (Title/Price) missing from scraped nodes.`, 'error');
          setIsSimulating(false);
          return;
        }

        // Parse price
        const numericPrice = parseFloat(priceText.replace(/[^\d.]/g, '')) || 0.0;
        addLog(`Normalized parsed price value: $${numericPrice.toFixed(2)}`, 'info');

        // Update active variables for the Telegram section link trigger
        onUpdateScrapedDetails(titleText, priceText);

        // Database lookup / edit
        const existingRecord = db.find(r => r.url === config.targetUrl);

        if (!existingRecord) {
          addLog(`No existing record found for URL. Creating new item row.`, 'info');
          const newRecord: DBRecord = {
            url: config.targetUrl,
            title: titleText,
            lastPrice: numericPrice,
            status: statusText,
            updatedAt: new Date().toLocaleTimeString()
          };
          setDb([newRecord]);
          addLog(`Successfully registered first-time tracker.`, 'success');
        } else {
          const oldPrice = existingRecord.lastPrice;
          addLog(`Existing item hit. Comparing current price ($${numericPrice.toFixed(2)}) against SQLite stored record ($${oldPrice.toFixed(2)})...`, 'info');

          if (numericPrice < oldPrice) {
            addLog(`PRICE DROP ALERT TRIGGERED! Saved: $${oldPrice.toFixed(2)} | Target: $${numericPrice.toFixed(2)}`, 'alert');
            // Update db record
            setDb(prev => prev.map(r => r.url === config.targetUrl ? {
              ...r,
              title: titleText,
              lastPrice: numericPrice,
              status: statusText,
              updatedAt: new Date().toLocaleTimeString()
            } : r));
            setTrackingBaseline(numericPrice);
            addLog(`SQLite Database row updated with new low price.`, 'success');
          } else if (numericPrice > oldPrice) {
            addLog(`Price ($${numericPrice.toFixed(2)}) is higher than current record baseline ($${oldPrice.toFixed(2)}). Storing updated stats, keeping baseline benchmark intact.`, 'warning');
            setDb(prev => prev.map(r => r.url === config.targetUrl ? {
              ...r,
              status: statusText,
              updatedAt: new Date().toLocaleTimeString()
            } : r));
          } else {
            addLog(`No price differential detected. Database remains unchanged.`, 'info');
            setDb(prev => prev.map(r => r.url === config.targetUrl ? {
              ...r,
              status: statusText,
              updatedAt: new Date().toLocaleTimeString()
            } : r));
          }
        }
      } catch (err: any) {
        addLog(`Internal scraping logic evaluation error: ${err.message}`, 'error');
      }
      setIsSimulating(false);
    }, 1800);
  };

  return (
    <div id="scraper-simulator-workspace" className="space-y-6">
      {/* 2-Column Row for HTML Input & Terminal logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Mock HTML editor */}
        <div className="lg:col-span-6 flex flex-col border border-white/10 rounded-none bg-[#0D0D0F] overflow-hidden shadow-lg h-[400px]">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#121214] border-b border-white/10">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-emerald-500" />
              <span className="text-[11px] font-mono text-emerald-500 uppercase tracking-[0.2em]">HTML Simulator</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/5 rounded-sm px-2 py-0.5 border border-white/10 text-[9px] font-mono text-gray-400">
              ⚡ LIVE BEAUTIFUL_SOUP TARGET
            </div>
          </div>
          
          <div className="flex-1 p-3 font-mono text-xs overflow-hidden flex flex-col bg-[#0A0A0B]">
            <label htmlFor="html-mock-textarea" className="sr-only">HTML Mock Simulator Editor</label>
            <textarea
              id="html-mock-textarea"
              value={mockHtml}
              onChange={(e) => setMockHtml(e.target.value)}
              className="w-full flex-1 bg-[#0D0D0F] text-emerald-400 font-mono p-3 rounded-none border border-white/10 focus:outline-none focus:border-emerald-500/50 resize-none overflow-y-auto custom-scrollbar"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Live System Logging terminal */}
        <div className="lg:col-span-6 flex flex-col border border-white/10 rounded-none bg-[#0D0D0F] overflow-hidden shadow-lg h-[400px]">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#121214] border-b border-white/10">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-sky-400" />
              <span className="text-[11px] font-mono text-sky-400 uppercase tracking-[0.2em]">Scraping Console Terminal</span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={clearLogs}
                className="text-[9px] font-mono uppercase text-gray-400 hover:text-white px-2 py-1 rounded-none border border-white/10 bg-white/5 cursor-pointer"
                id="btn-clear-logs"
              >
                Clear
              </button>
              <button
                onClick={handleRunScrape}
                disabled={isSimulating}
                className={`flex items-center gap-1.5 px-3 py-1 font-mono text-[10px] uppercase font-bold rounded-none border cursor-pointer transition-all ${
                  isSimulating 
                    ? 'bg-white/5 border-white/10 text-gray-500 cursor-not-allowed' 
                    : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-black shadow-md shadow-emerald-500/10'
                }`}
                id="btn-trigger-scrape"
              >
                <Play className={`w-3 h-3 ${isSimulating ? 'animate-spin' : ''}`} />
                {isSimulating ? 'Scraping...' : 'Run Test'}
              </button>
            </div>
          </div>

          {/* Terminal stream */}
          <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-1.5 custom-scrollbar bg-[#0A0A0B]">
            {logs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-650 space-y-2">
                <Terminal className="w-8 h-8 text-white/5 animate-pulse" />
                <p className="text-[10px] uppercase font-mono tracking-wider">Hit &ldquo;Run Test&rdquo; to execute script logic on simulated html above.</p>
              </div>
            ) : (
              logs.map((log, index) => {
                let textClass = 'text-slate-400';
                let tagColor = 'bg-slate-800 text-slate-400';

                if (log.level === 'success') {
                  textClass = 'text-emerald-400';
                  tagColor = 'bg-emerald-950 text-emerald-400 border border-emerald-950/40';
                } else if (log.level === 'warning') {
                  textClass = 'text-amber-400';
                  tagColor = 'bg-amber-950 text-amber-400 border border-amber-950/40';
                } else if (log.level === 'error') {
                  textClass = 'text-rose-400';
                  tagColor = 'bg-rose-950 text-rose-400 border border-rose-950/40';
                } else if (log.level === 'alert') {
                  textClass = 'text-cyan-400 font-bold';
                  tagColor = 'bg-cyan-950 text-cyan-400 border border-cyan-950/40';
                }

                return (
                  <div key={index} className="flex gap-2.5 items-start py-0.5" id={`log-item-${index}`}>
                    <span className="text-[10px] text-gray-600 select-none pt-0.5">{log.timestamp}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-none tracking-wider uppercase flex-shrink-0 leading-none ${tagColor}`}>
                      {log.level}
                    </span>
                    <span className={`flex-1 break-all leading-normal ${textClass}`}>{log.message}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* SQLite status representation table */}
      <div className="border border-white/10 p-5 rounded-none bg-[#0D0D0F]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-none bg-white/5 border border-white/10">
              <Database className="w-4 h-4 text-emerald-400" />
            </span>
            <div>
              <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-500 flex items-center gap-2">
                Simulated Local SQLite Database: <span className="text-white select-all">{config.dbName}</span>
              </h3>
              <p className="text-[10px] font-mono text-gray-500">Maintains values and triggers delta compared to baseline</p>
            </div>
          </div>
          <div className="flex items-center gap-3 self-end sm:self-auto">
            <div className="flex items-center gap-1.5">
              <label htmlFor="input-baseline" className="text-[10px] font-mono text-gray-500 uppercase">Baseline:</label>
              <input 
                id="input-baseline"
                type="number"
                value={trackingBaseline || ''}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setTrackingBaseline(isNaN(val) ? null : val);
                }}
                placeholder="950.00"
                className="w-20 bg-[#0A0A0B] border border-white/10 text-[11px] py-1 px-1.5 rounded-none text-white text-right focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <button
              onClick={resetDb}
              className="text-[9px] font-mono uppercase text-gray-400 hover:text-white px-2 py-1.5 rounded-none border border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer flex items-center gap-1 transition-all"
              id="btn-reset-db"
            >
              <RefreshCw className="w-3 h-3 text-gray-400" />
              Reset State
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-none border border-white/10 bg-[#0A0A0B]">
          <table className="w-full text-left font-mono text-[11px] select-none">
            <thead>
              <tr className="bg-[#121214]/50 text-gray-500 border-b border-white/10 uppercase tracking-widest">
                <th className="py-2.5 px-4 font-normal">Registered URL</th>
                <th className="py-2.5 px-4 font-normal">Product Title</th>
                <th className="py-2.5 px-4 font-normal">Saved baseline</th>
                <th className="py-2.5 px-4 font-normal">Stock Status</th>
                <th className="py-2.5 px-4 font-normal text-right">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-gray-300">
              {db.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-gray-500 font-mono">
                    No active database schema or records created yet.
                  </td>
                </tr>
              ) : (
                db.map((record, index) => (
                  <tr key={index} className="hover:bg-[#121214]/30 transition-colors">
                    <td className="py-2.5 px-4 max-w-[160px] truncate text-gray-500" title={record.url}>
                      {record.url}
                    </td>
                    <td className="py-2.5 px-4 text-white font-medium">{record.title}</td>
                    <td className="py-2.5 px-4 text-[#10b981] font-bold">${record.lastPrice.toFixed(2)}</td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none bg-emerald-500/5 border border-emerald-500/20 text-[10px] text-emerald-400">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        {record.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right text-gray-600 text-[11px]">{record.updatedAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
