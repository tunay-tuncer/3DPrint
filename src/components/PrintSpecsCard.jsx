import { Clock, Layers, Minus, Package, Plus, Scale } from 'lucide-react';
import { formatTRY } from '../utils/pricing';

const PrintSpecsCard = ({ project, rates, onChange }) => {
  const materials = Object.values(rates.materials);

  const handleNumericInput = (field, rawValue, { max } = {}) => {
    if (rawValue === '') {
      onChange({ [field]: '' });
      return;
    }
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const clamped = max !== undefined ? Math.min(max, parsed) : parsed;
    onChange({ [field]: String(clamped) });
  };

  const adjustStepper = (field, delta, min = 1, max = 99) => {
    const current = Number(project[field]) || min;
    const next = Math.min(max, Math.max(min, current + delta));
    onChange({ [field]: next });
  };

  return (
    <section className="card" aria-labelledby="specs-heading">
      <div className="card__header">
        <div>
          <h2 id="specs-heading" className="card__title">Print Specifications</h2>
          <p className="card__subtitle">Enter sliced stats for a single unit</p>
        </div>
      </div>

      <div className="specs-grid">
        <div className="field field--full">
          <label htmlFor="project-name" className="field__label">
            Project / Student Note <span className="field__optional">(optional)</span>
          </label>
          <input
            id="project-name"
            type="text"
            className="text-input"
            placeholder="e.g. Ahmet — Robot Arm Bracket"
            value={project.projectName}
            onChange={(e) => onChange({ projectName: e.target.value })}
          />
        </div>

        <div className="field field--full">
          <span className="field__label" id="material-label">Filament Material</span>
          <div className="segmented-control" role="radiogroup" aria-labelledby="material-label">
            {materials.map((mat) => {
              const isSelected = project.material === mat.id;
              return (
                <button
                  key={mat.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`segmented-control__option ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onChange({ material: mat.id })}
                >
                  <span className="segmented-control__name">{mat.name}</span>
                  <span className="segmented-control__meta">
                    {formatTRY(mat.pricePerKg)}/kg · {mat.wastePercent}% waste
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <label htmlFor="filament-grams" className="field__label">
            <Scale size={14} aria-hidden="true" />
            Filament Weight
          </label>
          <div className="input-affix">
            <input
              id="filament-grams"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="0"
              className="text-input text-input--num"
              value={project.filamentGrams}
              onChange={(e) => handleNumericInput('filamentGrams', e.target.value)}
            />
            <span className="input-affix__unit">g</span>
          </div>
        </div>

        <div className="field">
          <span className="field__label">
            <Clock size={14} aria-hidden="true" />
            Print Time
          </span>
          <div className="time-pair">
            <div className="input-affix">
              <input
                id="print-hours"
                aria-label="Print hours"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                placeholder="0"
                className="text-input text-input--num"
                value={project.printHours}
                onChange={(e) => handleNumericInput('printHours', e.target.value)}
              />
              <span className="input-affix__unit">h</span>
            </div>
            <div className="input-affix">
              <input
                id="print-minutes"
                aria-label="Print minutes"
                type="number"
                inputMode="numeric"
                min="0"
                max="59"
                step="1"
                placeholder="0"
                className="text-input text-input--num"
                value={project.printMinutes}
                onChange={(e) =>
                  handleNumericInput('printMinutes', e.target.value, { max: 59 })
                }
              />
              <span className="input-affix__unit">m</span>
            </div>
          </div>
        </div>

        <div className="field">
          <span className="field__label">
            <Layers size={14} aria-hidden="true" />
            Build Plates
            {project.plateCount > 1 && (
              <span className="field__fee-hint">
                +{formatTRY((project.plateCount - 1) * rates.services.extraPlate)}
              </span>
            )}
          </span>
          <div className="stepper">
            <button
              type="button"
              className="stepper__btn"
              onClick={() => adjustStepper('plateCount', -1, 1, 50)}
              disabled={project.plateCount <= 1}
              aria-label="Decrease plate count"
            >
              <Minus size={15} />
            </button>
            <span className="stepper__value" aria-live="polite">
              {project.plateCount}
            </span>
            <button
              type="button"
              className="stepper__btn"
              onClick={() => adjustStepper('plateCount', 1, 1, 50)}
              aria-label="Increase plate count"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>

        <div className="field">
          <span className="field__label">
            <Package size={14} aria-hidden="true" />
            Quantity
            {project.quantity > 1 && (
              <span className="field__fee-hint">×{project.quantity} pcs</span>
            )}
          </span>
          <div className="stepper">
            <button
              type="button"
              className="stepper__btn"
              onClick={() => adjustStepper('quantity', -1, 1, 99)}
              disabled={project.quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Minus size={15} />
            </button>
            <span className="stepper__value" aria-live="polite">
              {project.quantity}
            </span>
            <button
              type="button"
              className="stepper__btn"
              onClick={() => adjustStepper('quantity', 1, 1, 99)}
              aria-label="Increase quantity"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PrintSpecsCard;
