import { useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';

interface PromptCardProps {
  label?: string;
  metaText?: string;
  prompt: string;
  onRegenerate?: () => Promise<void> | void;
  isRegenerating?: boolean;
}

export function PromptCard({
  label = 'Prompt Gambar (English)',
  metaText,
  prompt,
  onRegenerate,
  isRegenerating = false,
}: PromptCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = prompt;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span className="font-semibold text-zinc-800">{label}</span>
          {metaText && (
            <>
              <span aria-hidden="true">·</span>
              <span>{metaText}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isRegenerating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
              <span>{isRegenerating ? 'Menyusun...' : 'Regenerate Prompt'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Prompt Tersalin' : 'Copy Prompt'}</span>
          </button>
        </div>
      </div>

      <pre className="font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words text-zinc-800 bg-[#F4F5F7] border border-zinc-200 rounded-xl p-4 select-all">
        {prompt}
      </pre>
    </div>
  );
}
