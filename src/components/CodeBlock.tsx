import { useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';

interface CodeBlockProps {
  code: string;
  filename: string;
}

export default function CodeBlock({ code, filename }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Basic Python Syntax Highlighter using regex
  const highlightPython = (rawCode: string) => {
    // Escape HTML special characters
    let escaped = rawCode
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Mark comments
    escaped = escaped.replace(/(#[^\n]*)/g, '<span class="text-slate-500 italic">$1</span>');

    // Mark keywords
    const keywords = [
      'def', 'class', 'import', 'from', 'as', 'return', 'if', 'else', 'elif',
      'try', 'except', 'finally', 'try', 'print', 'with', 'in', 'and', 'or', 'not',
      'True', 'False', 'None', 'None', 'global', 'for', 'while', 'pass', 'raise'
    ];
    
    // Regexp to avoid matches inside HTML tags/class strings
    keywords.forEach(keyword => {
      const regex = new RegExp(`\\b(${keyword})\\b`, 'g');
      // Only replace if not inside span tags
      escaped = escaped.replace(regex, `<span class="text-amber-500 font-semibold">$1</span>`);
    });

    // Mark string literals (single/double quotes)
    escaped = escaped.replace(/(["'])(.*?)\1/g, '<span class="text-emerald-400 font-mono">"$2"</span>');

    // Numbers
    escaped = escaped.replace(/\b(\d+(\.\d+)?)\b/g, '<span class="text-blue-400">$1</span>');

    // Match function calls
    escaped = escaped.replace(/\b([a-zA-Z_]\w*)\s*(?=\()/g, '<span class="text-sky-400 font-medium">$1</span>');

    return escaped;
  };

  return (
    <div id={`codeblock-${filename.replace('.', '-')}`} className="relative border border-white/10 rounded-sm overflow-hidden bg-[#0D0D0F] font-mono text-sm leading-6 shadow-xl flex flex-col h-full max-h-[550px]">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#121214] border-b border-white/10 text-gray-400 select-none">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 bg-rose-500/80 rounded-none"></span>
            <span className="w-2.5 h-2.5 bg-amber-500/80 rounded-none"></span>
            <span className="w-2.5 h-2.5 bg-emerald-500/80 rounded-none"></span>
          </div>
          <span className="text-[11px] font-mono tracking-wider ml-2 text-gray-300 uppercase">{filename}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="p-1 px-2.5 rounded-sm text-[10px] uppercase font-mono tracking-wider transition-all flex items-center gap-1.5 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-250 cursor-pointer"
            id={`btn-copy-${filename.replace('.', '-')}`}
            aria-label="Copy code"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400 font-bold">COPIED</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 text-gray-400" />
                <span>COPY</span>
              </>
            )}
          </button>
          
          <button
            onClick={handleDownload}
            className="p-1 px-2 rounded-sm bg-white/5 border border-white/10 hover:bg-white/10 text-gray-350 transition-all flex items-center justify-center cursor-pointer"
            title="Download Script"
            id={`btn-download-${filename.replace('.', '-')}`}
            aria-label="Download script"
          >
            <Download className="w-3 h-3 text-gray-400 hover:text-white" />
          </button>
        </div>
      </div>
      
      <div className="flex-1 overflow-auto p-4 custom-scrollbar">
        <pre className="text-xs md:text-sm text-gray-300 whitespace-pre">
          <code dangerouslySetInnerHTML={{ __html: highlightPython(code) }} />
        </pre>
      </div>
    </div>
  );
}
