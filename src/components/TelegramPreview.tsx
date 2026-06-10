import { Send, Eye, MoreVertical, BellOff, ChevronRight } from 'lucide-react';
import { TelegramConfig } from '../types';

interface TelegramPreviewProps {
  config: TelegramConfig;
}

export default function TelegramPreview({ config }: TelegramPreviewProps) {
  const urgencyHeader = config.includeUrgency ? "🔥 COMPETING DEAL ALERT! 🔥" : "📢 NEW DEAL IS LIVE! 📢";
  const title = config.productTitle || "Modern Ergonomic Office Chair";
  const price = config.dealPrice || "$49.99";
  const link = config.affiliateLink || "https://example.com/deal";

  return (
    <div id="telegram-preview-container" className="flex flex-col h-full bg-[#0D0D0F] border border-white/10 rounded-none overflow-hidden shadow-lg select-none">
      {/* Telegram Channel Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#1e2733] border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-500 to-sky-600 flex items-center justify-center font-bold text-white text-sm shadow-md">
            DH
          </div>
          <div>
            <div className="text-sm font-semibold text-white flex items-center gap-1">
              Affiliate Deal Hub
              <span className="inline-block w-4 h-4 bg-teal-400 rounded-full flex items-center justify-center text-[9px] text-[#1e2733] font-black">✓</span>
            </div>
            <div className="text-xs text-sky-400/80">14,821 subscribers</div>
          </div>
        </div>
        <div className="flex items-center gap-3 text-slate-400">
          <MoreVertical className="w-5 h-5 hover:text-white cursor-pointer" />
        </div>
      </div>

      {/* Message Area */}
      <div className="flex-1 bg-[#0f141c] bg-radial-gradient-chat p-4 overflow-y-auto space-y-4 min-h-[300px]">
        {/* Date Separator */}
        <div className="flex justify-center">
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-slate-800/80 text-slate-400 font-medium">
            Today
          </span>
        </div>

        {/* Message Bubble */}
        <div className="max-w-[85%] ml-auto bg-[#182533] border border-slate-800 rounded-2xl rounded-tr-none p-3 shadow-md relative group">
          {/* Channel Name Pin */}
          <div className="text-xs font-bold text-sky-400 mb-1.5 select-none">Affiliate Deal Hub</div>
          
          <div className="space-y-2 text-sm text-slate-200">
            {/* Urgency Alert */}
            <p className="font-bold text-orange-400 tracking-wide text-xs md:text-sm">
              {urgencyHeader}
            </p>

            {/* Product Title */}
            <p className="font-bold text-white leading-snug">
              🎯 {title}
            </p>

            {/* Price Description */}
            <p className="leading-relaxed">
              💵 <strong>Exclusive Strike Price:</strong> <code className="bg-[#111c27] text-amber-400 px-1.5 py-0.5 rounded border border-slate-800 font-mono font-bold text-xs">{price}</code>
            </p>

            {/* Tagline */}
            <p className="text-xs text-slate-400 italic">
              ⚡ <em>Limited quantities available at this price point!</em>
            </p>

            {/* Call to Action */}
            <p className="pt-1.5 border-t border-slate-800/50">
              👉 <a href={link} target="_blank" rel="noopener noreferrer" className="text-sky-400 underline font-semibold hover:text-sky-300 transition-colors inline-flex items-center gap-1">
                Buy Now & Claim Deal!
              </a>
            </p>
          </div>

          {/* Message Meta Info */}
          <div className="flex items-center justify-end gap-1.5 text-[10px] text-slate-400 mt-2 select-none">
            <Eye className="w-3.5 h-3.5" />
            <span>1.2K</span>
            <span className="ml-1">01:52 PM</span>
          </div>

          {/* Simulated Quick Link Button Footer */}
          <div className="mt-2.5 pt-2 border-t border-slate-800">
            <a 
              href={link} 
              target="_blank" 
              rel="noopener" 
              className="w-full py-2 bg-sky-600/20 hover:bg-sky-600/35 border border-sky-500/40 hover:border-sky-500/60 transition-all rounded-lg text-xs font-bold text-sky-300 flex items-center justify-center gap-1 cursor-pointer"
            >
              🛒 Buy Now on Store
              <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Telegram Channel Footer */}
      <div className="px-4 py-2 bg-[#17212b] border-t border-slate-800 flex items-center justify-center text-slate-400 select-none">
        <button className="flex items-center gap-2 text-xs font-semibold hover:text-white transition-colors cursor-pointer py-1.5">
          <BellOff className="w-4 h-4 text-slate-400" />
          MUTE
        </button>
      </div>
    </div>
  );
}
