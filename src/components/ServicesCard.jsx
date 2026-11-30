import {
  Check,
  Droplets,
  FileCog,
  Palette,
  PenTool,
  Puzzle,
  Scissors,
  ShoppingBag,
} from 'lucide-react';
import { DESIGN_SERVICE_ITEMS, MODEL_EDITING_TIERS } from '../utils/defaults';
import { formatTRY } from '../utils/pricing';

const SERVICE_ICONS = {
  stlConversion: FileCog,
  modelCut: Scissors,
  connectionProfileDesign: Puzzle,
};

const ServicesCard = ({ project, rates, onChange }) => {
  const activeMaterial = rates.materials[project.material] || rates.materials.pla;

  const toggleService = (key) => {
    onChange({
      services: {
        ...project.services,
        [key]: !project.services[key],
      },
    });
  };

  const handleFlushChange = (rawValue) => {
    if (rawValue === '') {
      onChange({ flushGrams: '' });
      return;
    }
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onChange({ flushGrams: String(parsed) });
  };

  const handleCustomPriceChange = (rawValue) => {
    if (rawValue === '') {
      onChange({ customSpoolPrice: '' });
      return;
    }
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onChange({ customSpoolPrice: String(parsed) });
  };

  const spoolOptions = [
    {
      id: 'none',
      label: 'In Stock',
      meta: 'Use my filament',
    },
    {
      id: 'shared',
      label: 'Shared Spool',
      meta: `Grams + ${formatTRY(rates.services.customSpoolSharedFee)} fee`,
    },
    {
      id: 'full',
      label: 'Full Spool',
      meta: `${formatTRY(project.customSpoolPrice || activeMaterial.pricePerKg)} pass-through`,
    },
  ];

  return (
    <div className="services-stack">
      <section className="card" aria-labelledby="design-services-heading">
        <div className="card__header">
          <div>
            <h2 id="design-services-heading" className="card__title">
              Design &amp; File Prep
            </h2>
            <p className="card__subtitle">One-time fees applied once per project</p>
          </div>
        </div>

        {/* 4-Tier Model Editing Selector */}
        <div className="model-edit-block">
          <div className="model-edit-block__header">
            <span className="field__label" id="model-edit-label">
              <PenTool size={14} aria-hidden="true" />
              Model Editing Effort
            </span>
            {project.modelEditingTier !== 'none' && (
              <span className="fee-tag">
                +
                {formatTRY(
                  rates.services[
                    MODEL_EDITING_TIERS.find((t) => t.id === project.modelEditingTier)?.rateKey
                  ] || 0
                )}
              </span>
            )}
          </div>

          <div
            className="segmented-control segmented-control--4"
            role="radiogroup"
            aria-labelledby="model-edit-label"
          >
            {MODEL_EDITING_TIERS.map((tier) => {
              const isSelected = project.modelEditingTier === tier.id;
              const tierFee = tier.rateKey ? rates.services[tier.rateKey] : 0;

              return (
                <button
                  key={tier.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`segmented-control__option ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onChange({ modelEditingTier: tier.id })}
                >
                  <span className="segmented-control__name">{tier.label}</span>
                  <span className="segmented-control__meta">
                    {tierFee > 0 ? `+${formatTRY(tierFee)} · ` : ''}
                    {tier.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="service-cards-grid service-cards-grid--3">
          {DESIGN_SERVICE_ITEMS.map((item) => {
            const Icon = SERVICE_ICONS[item.key] || PenTool;
            const isActive = Boolean(project.services[item.key]);
            const fee = rates.services[item.key];

            return (
              <button
                key={item.key}
                type="button"
                role="switch"
                aria-checked={isActive}
                className={`service-tile ${isActive ? 'is-active' : ''}`}
                onClick={() => toggleService(item.key)}
              >
                <div className="service-tile__top">
                  <span className="service-tile__icon">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="service-tile__price">+{formatTRY(fee)}</span>
                </div>
                <div className="service-tile__body">
                  <span className="service-tile__title">{item.label}</span>
                  <span className="service-tile__desc">{item.description}</span>
                </div>
                <span className="service-tile__check" aria-hidden="true">
                  {isActive && <Check size={12} strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card" aria-labelledby="production-heading">
        <div className="card__header">
          <div>
            <h2 id="production-heading" className="card__title">
              AMS Lite &amp; Finishing
            </h2>
            <p className="card__subtitle">Multi-color handling, post-processing &amp; spool sourcing</p>
          </div>
        </div>

        <div className="production-list">
          {/* AMS Multi-Color */}
          <div className={`toggle-row-card ${project.multiColor ? 'is-active' : ''}`}>
            <button
              type="button"
              role="switch"
              aria-checked={project.multiColor}
              className="toggle-row-card__trigger"
              onClick={() => onChange({ multiColor: !project.multiColor })}
            >
              <div className="toggle-row-card__info">
                <span className="service-tile__icon">
                  <Palette size={16} aria-hidden="true" />
                </span>
                <div>
                  <div className="toggle-row-card__title-row">
                    <span className="toggle-row-card__title">AMS Lite Multi-Color</span>
                    <span className="fee-tag">+{formatTRY(rates.services.amsHandling)}</span>
                  </div>
                  <p className="toggle-row-card__desc">
                    Covers swap risk &amp; optional extra flush/purge waste
                  </p>
                </div>
              </div>
              <span className={`switch-pill ${project.multiColor ? 'is-on' : ''}`} aria-hidden="true">
                <span className="switch-pill__thumb" />
              </span>
            </button>

            {project.multiColor && (
              <div className="toggle-row-card__extra">
                <label htmlFor="flush-grams" className="field__label">
                  Extra Flush / Purge Waste <span className="field__optional">(if not already in Filament Weight)</span>
                </label>
                <div className="input-affix input-affix--compact">
                  <input
                    id="flush-grams"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="0"
                    className="text-input text-input--num"
                    value={project.flushGrams}
                    onChange={(e) => handleFlushChange(e.target.value)}
                  />
                  <span className="input-affix__unit">g</span>
                </div>
              </div>
            )}
          </div>

          {/* Gluing / Assembly */}
          <div className={`toggle-row-card ${project.services.gluing ? 'is-active' : ''}`}>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(project.services.gluing)}
              className="toggle-row-card__trigger"
              onClick={() => toggleService('gluing')}
            >
              <div className="toggle-row-card__info">
                <span className="service-tile__icon">
                  <Droplets size={16} aria-hidden="true" />
                </span>
                <div>
                  <div className="toggle-row-card__title-row">
                    <span className="toggle-row-card__title">Gluing &amp; Assembly</span>
                    <span className="fee-tag">
                      +{formatTRY(rates.services.gluing)}
                      {project.quantity > 1 ? ' / pc' : ''}
                    </span>
                  </div>
                  <p className="toggle-row-card__desc">
                    Adhesive &amp; manual alignment of multi-part prints
                  </p>
                </div>
              </div>
              <span
                className={`switch-pill ${project.services.gluing ? 'is-on' : ''}`}
                aria-hidden="true"
              >
                <span className="switch-pill__thumb" />
              </span>
            </button>
          </div>

          {/* Custom Filament Spool Sourcing */}
          <div className="spool-selector">
            <div className="spool-selector__header">
              <span className="field__label">
                <ShoppingBag size={14} aria-hidden="true" />
                Custom Filament Purchase
              </span>
              <span className="field__optional">0% markup on pass-through spool</span>
            </div>

            <div className="segmented-control segmented-control--3" role="radiogroup" aria-label="Custom filament purchase mode">
              {spoolOptions.map((opt) => {
                const isSelected = project.customSpoolMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`segmented-control__option ${isSelected ? 'is-active' : ''}`}
                    onClick={() => onChange({ customSpoolMode: opt.id })}
                  >
                    <span className="segmented-control__name">{opt.label}</span>
                    <span className="segmented-control__meta">{opt.meta}</span>
                  </button>
                );
              })}
            </div>

            {project.customSpoolMode !== 'none' && (
              <div className="spool-selector__custom-price">
                <label htmlFor="custom-spool-price" className="field__label">
                  Spool Price Override{' '}
                  <span className="field__optional">
                    (default {formatTRY(activeMaterial.pricePerKg)}/kg)
                  </span>
                </label>
                <div className="input-affix input-affix--compact">
                  <input
                    id="custom-spool-price"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    placeholder={String(activeMaterial.pricePerKg)}
                    className="text-input text-input--num"
                    value={project.customSpoolPrice}
                    onChange={(e) => handleCustomPriceChange(e.target.value)}
                  />
                  <span className="input-affix__unit">₺</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ServicesCard;
