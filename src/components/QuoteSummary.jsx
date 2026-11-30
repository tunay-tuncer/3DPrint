import { useState } from 'react';
import { BookmarkPlus, Check, Copy, Info } from 'lucide-react';
import { PRICING_TIERS } from '../utils/defaults';
import { formatCustomerQuote, formatDuration, formatTRY } from '../utils/pricing';

const MARKUP_MIN = 20;
const MARKUP_MAX = 400;

const QuoteSummary = ({ project, quote, rates, onMarkupChange, onSaveQuote }) => {
  const [quoteLang, setQuoteLang] = useState('tr');
  const [copied, setCopied] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  const multiplierLabel = `${(1 + project.markupPercent / 100).toFixed(2).replace(/\.00$/, '.0')}×`;

  const sliderProgress = Math.min(
    100,
    Math.max(0, ((project.markupPercent - MARKUP_MIN) / (MARKUP_MAX - MARKUP_MIN)) * 100)
  );

  // Stacked visual bar segments (as % of suggestedPrice)
  const totalForBar = quote.suggestedPrice > 0 ? quote.suggestedPrice : 1;
  const materialBarCost = quote.filamentCost + quote.customSpoolCost;
  const machineBarCost = quote.electricityCost + quote.machineWearCost;
  const servicesBarCost = quote.servicesTotal + quote.jobSetupFee;
  const purePrintProfitBar = Math.max(
    0,
    quote.suggestedPrice - materialBarCost - machineBarCost - servicesBarCost
  );

  const barSegments = quote.hasAnyInput
    ? [
        {
          id: 'material',
          label: 'Material',
          value: materialBarCost,
          pct: (materialBarCost / totalForBar) * 100,
        },
        {
          id: 'machine',
          label: 'A1 + Energy',
          value: machineBarCost,
          pct: (machineBarCost / totalForBar) * 100,
        },
        {
          id: 'services',
          label: 'Services',
          value: servicesBarCost,
          pct: (servicesBarCost / totalForBar) * 100,
        },
        {
          id: 'profit',
          label: 'Markup',
          value: purePrintProfitBar,
          pct: (purePrintProfitBar / totalForBar) * 100,
        },
      ].filter((seg) => seg.pct > 0.4)
    : [];

  const handleCopy = async () => {
    if (!quote.hasAnyInput) return;
    const text = formatCustomerQuote(project, quote, quoteLang);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSave = () => {
    if (!quote.hasAnyInput) return;
    onSaveQuote();
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1800);
  };

  return (
    <aside id="quote-summary" className="quote-panel" aria-label="Quote summary">
      <div className="quote-card">
        {/* Hero Price */}
        <div className="quote-hero">
          <div className="quote-hero__top">
            <span className="quote-hero__label">Suggested Price</span>
            {quote.minimumApplied && (
              <span className="min-badge" title={`Minimum job fee is ${formatTRY(rates.minimumJobPrice)}`}>
                <Info size={12} aria-hidden="true" />
                Min. fee applied
              </span>
            )}
          </div>

          <div className="quote-hero__price-row">
            <output className="quote-hero__price" aria-live="polite">
              {formatTRY(quote.suggestedPrice)}
            </output>
            {quote.quantity > 1 && quote.hasAnyInput && (
              <span className="per-unit-pill">
                {formatTRY(Math.round(quote.perUnitPrice))} / pc
              </span>
            )}
          </div>

          <div className="quote-kpis">
            <div className="kpi-box">
              <span className="kpi-box__label">True Cost</span>
              <span className="kpi-box__value">{formatTRY(quote.trueCost, 1)}</span>
            </div>
            <div className="kpi-box kpi-box--profit">
              <span className="kpi-box__label">Net Profit</span>
              <span className="kpi-box__value">+{formatTRY(quote.netProfit, 1)}</span>
            </div>
            <div className="kpi-box">
              <span className="kpi-box__label">Margin</span>
              <span className="kpi-box__value">
                {quote.hasAnyInput ? `${Math.round(quote.effectiveMarginPercent)}%` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Pricing Tier Presets + Range Slider */}
        <div className="quote-section">
          <div className="tier-header">
            <label htmlFor="markup-slider" className="tier-header__label">
              Cost Multiplier <span className="field__optional">(on-demand margin)</span>
            </label>
            <span className="tier-header__value">
              {multiplierLabel} <span className="field__optional">(+{project.markupPercent}%)</span>
            </span>
          </div>

          <div className="tier-pills">
            {PRICING_TIERS.map((tier) => {
              const isSelected = project.markupPercent === tier.markup;
              return (
                <button
                  key={tier.id}
                  type="button"
                  className={`tier-pill ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onMarkupChange(tier.markup)}
                >
                  <span>{tier.label}</span>
                  <span className="tier-pill__pct">{tier.multiplier}</span>
                </button>
              );
            })}
          </div>

          <input
            id="markup-slider"
            type="range"
            className="range-slider"
            min={MARKUP_MIN}
            max={MARKUP_MAX}
            step="5"
            value={project.markupPercent}
            aria-valuetext={`${multiplierLabel} cost multiplier (+${project.markupPercent}% markup)`}
            style={{ '--slider-progress': `${sliderProgress}%` }}
            onChange={(e) => onMarkupChange(Number(e.target.value))}
          />
        </div>

        {/* Visual Stacked Bar */}
        <div className="quote-section">
          <div className="cost-bar" aria-label="Cost distribution">
            {barSegments.length > 0 ? (
              barSegments.map((seg) => (
                <div
                  key={seg.id}
                  className={`cost-bar__seg cost-bar__seg--${seg.id}`}
                  style={{ width: `${seg.pct}%` }}
                  title={`${seg.label}: ${formatTRY(seg.value, 1)}`}
                />
              ))
            ) : (
              <div className="cost-bar__empty" />
            )}
          </div>

          <div className="cost-legend">
            <span className="legend-item">
              <i className="legend-dot legend-dot--material" /> Material
            </span>
            <span className="legend-item">
              <i className="legend-dot legend-dot--machine" /> A1 &amp; Energy
            </span>
            <span className="legend-item">
              <i className="legend-dot legend-dot--services" /> Services
            </span>
            <span className="legend-item">
              <i className="legend-dot legend-dot--profit" /> Markup
            </span>
          </div>
        </div>

        {/* Itemized Receipt Breakdown */}
        <div className="quote-section">
          <h3 className="receipt-heading">Cost Breakdown</h3>
          <dl className="receipt-list">
            <div className="receipt-row">
              <dt>
                {quote.materialName} Filament
                {quote.totalGrams > 0 && (
                  <span className="receipt-meta">
                    {Math.round(quote.totalGrams)}g + waste
                  </span>
                )}
              </dt>
              <dd>{formatTRY(quote.filamentCost, 1)}</dd>
            </div>

            {quote.customSpoolCost > 0 && (
              <div className="receipt-row">
                <dt>
                  {project.customSpoolMode === 'full'
                    ? `Dedicated Spool (×${quote.fullSpoolsNeeded})`
                    : 'Custom Color Sourcing'}
                </dt>
                <dd>{formatTRY(quote.customSpoolCost, 1)}</dd>
              </div>
            )}

            <div className="receipt-row">
              <dt>
                Electricity ({rates.locationLabel})
                {quote.totalPrintHours > 0 && (
                  <span className="receipt-meta">
                    {quote.energyKwh.toFixed(2)} kWh
                  </span>
                )}
              </dt>
              <dd>{formatTRY(quote.electricityCost, 2)}</dd>
            </div>

            <div className="receipt-row">
              <dt>
                A1 Combo Wear &amp; Maint.
                {quote.totalPrintHours > 0 && (
                  <span className="receipt-meta">
                    {formatDuration(quote.totalPrintHours)} @ {formatTRY(quote.machineWearPerHour, 1)}/h
                  </span>
                )}
              </dt>
              <dd>{formatTRY(quote.machineWearCost, 1)}</dd>
            </div>

            {quote.jobSetupFee > 0 && (
              <div className="receipt-row receipt-row--accent">
                <dt>
                  Setup &amp; Handling
                  <span className="receipt-meta">Slicing, bed prep, cleanup &amp; handoff</span>
                </dt>
                <dd>+{formatTRY(quote.jobSetupFee)}</dd>
              </div>
            )}

            {quote.servicesTotal > 0 && (
              <div className="receipt-row receipt-row--accent">
                <dt>
                  Services &amp; Add-ons
                  <span className="receipt-meta">
                    {[
                      ...quote.activeDesignServices.map((s) => s.label),
                      quote.extraPlateCount > 0 ? `+${quote.extraPlateCount} plate` : null,
                      quote.amsHandlingFee > 0 ? 'AMS' : null,
                      quote.gluingCost > 0 ? 'Gluing' : null,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </dt>
                <dd>+{formatTRY(quote.servicesTotal)}</dd>
              </div>
            )}

            <div className="receipt-row receipt-row--total">
              <dt>
                Print Margin ({multiplierLabel} / +{project.markupPercent}%)
                {quote.totalPrintHours > 0 && quote.profitPerPrintHour > 0 && (
                  <span className="receipt-meta">
                    ~{formatTRY(quote.profitPerPrintHour, 0)}/hr net
                  </span>
                )}
              </dt>
              <dd>+{formatTRY(quote.printMarkupProfit, 1)}</dd>
            </div>
          </dl>
        </div>

        {/* Actions: Copy Customer Quote + Save */}
        <div className="quote-actions">
          <div className="copy-bar">
            <button
              type="button"
              className="btn btn--primary btn--full"
              disabled={!quote.hasAnyInput}
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check size={16} aria-hidden="true" />
                  Quote Copied!
                </>
              ) : (
                <>
                  <Copy size={16} aria-hidden="true" />
                  Copy {quoteLang.toUpperCase()} Quote
                </>
              )}
            </button>

            <div className="lang-toggle" role="group" aria-label="Quote message language">
              <button
                type="button"
                className={`lang-toggle__btn ${quoteLang === 'tr' ? 'is-active' : ''}`}
                onClick={() => setQuoteLang('tr')}
                title="Copy Turkish message for WhatsApp/DM"
              >
                TR
              </button>
              <button
                type="button"
                className={`lang-toggle__btn ${quoteLang === 'en' ? 'is-active' : ''}`}
                onClick={() => setQuoteLang('en')}
                title="Copy English message"
              >
                EN
              </button>
            </div>
          </div>

          <button
            type="button"
            className="btn btn--secondary btn--full"
            disabled={!quote.hasAnyInput}
            onClick={handleSave}
          >
            {savedFlash ? (
              <>
                <Check size={15} aria-hidden="true" />
                Saved to History
              </>
            ) : (
              <>
                <BookmarkPlus size={15} aria-hidden="true" />
                Save Quote to History
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};

export default QuoteSummary;
