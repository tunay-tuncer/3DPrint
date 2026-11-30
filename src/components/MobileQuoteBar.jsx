import { useState } from 'react';
import { ArrowDown, Check, Copy } from 'lucide-react';
import { formatCustomerQuote, formatTRY } from '../utils/pricing';

const MobileQuoteBar = ({ project, quote }) => {
  const [copied, setCopied] = useState(false);

  const handleJumpToSummary = () => {
    const el = document.getElementById('quote-summary');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleQuickCopy = async () => {
    if (!quote.hasAnyInput) return;
    const text = formatCustomerQuote(project, quote, 'tr');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mobile-quote-bar" role="region" aria-label="Live quote bar">
      <button
        type="button"
        className="mobile-quote-bar__summary"
        onClick={handleJumpToSummary}
      >
        <span className="mobile-quote-bar__price">{formatTRY(quote.suggestedPrice)}</span>
        <span className="mobile-quote-bar__meta">
          {quote.hasAnyInput
            ? `Cost ${formatTRY(quote.trueCost)} · +${formatTRY(quote.netProfit)} net`
            : 'Enter specs to calculate'}
        </span>
      </button>

      <div className="mobile-quote-bar__actions">
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={handleJumpToSummary}
          aria-label="Scroll to full breakdown"
        >
          <ArrowDown size={14} aria-hidden="true" />
          Details
        </button>

        <button
          type="button"
          className="btn btn--primary btn--sm"
          disabled={!quote.hasAnyInput}
          onClick={handleQuickCopy}
          aria-label="Copy Turkish quote"
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
};

export default MobileQuoteBar;
