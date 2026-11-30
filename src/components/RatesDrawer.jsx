import { useEffect, useRef } from 'react';
import { RotateCcw, X, Zap, Cpu, Disc3, Wrench } from 'lucide-react';
import { ELECTRICITY_PRESETS, ROUNDING_OPTIONS } from '../utils/defaults';
import { formatTRY, getMachineWearPerHour } from '../utils/pricing';

const RatesDrawer = ({ isOpen, rates, onUpdateRates, onResetDefaults, onClose }) => {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback for browsers without native closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const updateTop = (field, rawValue) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onUpdateRates({ ...rates, [field]: parsed });
  };

  const updateMaterial = (matKey, field, rawValue) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onUpdateRates({
      ...rates,
      materials: {
        ...rates.materials,
        [matKey]: {
          ...rates.materials[matKey],
          [field]: parsed,
        },
      },
    });
  };

  const updateService = (serviceKey, rawValue) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onUpdateRates({
      ...rates,
      services: {
        ...rates.services,
        [serviceKey]: parsed,
      },
    });
  };

  const wearPerHour = getMachineWearPerHour(rates);

  return (
    <dialog
      ref={dialogRef}
      className="drawer-dialog"
      closedby="any"
      aria-labelledby="rates-drawer-title"
      onClose={onClose}
    >
      <div className="drawer">
        <div className="drawer__header">
          <div>
            <h1 id="rates-drawer-title" className="drawer__title">
              Machine &amp; Shop Rates
            </h1>
            <p className="drawer__subtitle">
              Saved automatically in your browser for {rates.printerName}
            </p>
          </div>
          <button
            type="button"
            className="btn btn--icon"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close settings"
            autoFocus
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer__body">
          {/* Printer Wear */}
          <section className="drawer-section">
            <div className="drawer-section__head">
              <Cpu size={15} aria-hidden="true" />
              <h2>Bambu Lab A1 Combo Wear</h2>
              <span className="drawer-section__badge">
                {formatTRY(wearPerHour, 1)} / hr
              </span>
            </div>

            <div className="drawer-grid">
              <div className="field">
                <label htmlFor="rate-printer-cost" className="field__label">
                  Printer Cost
                </label>
                <div className="input-affix">
                  <input
                    id="rate-printer-cost"
                    type="number"
                    min="0"
                    step="500"
                    className="text-input text-input--num"
                    value={rates.printerCost}
                    onChange={(e) => updateTop('printerCost', e.target.value)}
                  />
                  <span className="input-affix__unit">₺</span>
                </div>
              </div>

              <div className="field">
                <label htmlFor="rate-lifespan" className="field__label">
                  Expected Lifespan
                </label>
                <div className="input-affix">
                  <input
                    id="rate-lifespan"
                    type="number"
                    min="100"
                    step="100"
                    className="text-input text-input--num"
                    value={rates.printerLifespanHours}
                    onChange={(e) => updateTop('printerLifespanHours', e.target.value)}
                  />
                  <span className="input-affix__unit">h</span>
                </div>
              </div>

              <div className="field field--full">
                <label htmlFor="rate-maint" className="field__label">
                  Maintenance Reserve (nozzles, PEI plate, PTFE, lube)
                </label>
                <div className="input-affix">
                  <input
                    id="rate-maint"
                    type="number"
                    min="0"
                    step="0.5"
                    className="text-input text-input--num text-input--wide-unit"
                    value={rates.maintenancePerHour}
                    onChange={(e) => updateTop('maintenancePerHour', e.target.value)}
                  />
                  <span className="input-affix__unit">₺/h</span>
                </div>
              </div>
            </div>
          </section>

          {/* Electricity (İzmir) */}
          <section className="drawer-section">
            <div className="drawer-section__head">
              <Zap size={15} aria-hidden="true" />
              <h2>Electricity Tariff ({rates.locationLabel})</h2>
            </div>

            <div className="preset-row">
              {ELECTRICITY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`mini-pill ${
                    Math.abs(rates.electricityRate - preset.value) < 0.01 ? 'is-active' : ''
                  }`}
                  onClick={() => updateTop('electricityRate', preset.value)}
                >
                  <span>{preset.label}</span>
                  <strong>{preset.value} ₺</strong>
                </button>
              ))}
            </div>

            <div className="field">
              <label htmlFor="rate-kwh" className="field__label">
                Custom Electricity Rate (taxes included)
              </label>
              <div className="input-affix">
                <input
                  id="rate-kwh"
                  type="number"
                  min="0"
                  step="0.05"
                  className="text-input text-input--num text-input--wide-unit"
                  value={rates.electricityRate}
                  onChange={(e) => updateTop('electricityRate', e.target.value)}
                />
                <span className="input-affix__unit">₺/kWh</span>
              </div>
            </div>
          </section>

          {/* Materials */}
          <section className="drawer-section">
            <div className="drawer-section__head">
              <Disc3 size={15} aria-hidden="true" />
              <h2>Filament Spools (PLA &amp; PETG)</h2>
            </div>

            {Object.values(rates.materials).map((mat) => (
              <div key={mat.id} className="material-rate-block">
                <p className="material-rate-block__title">{mat.name}</p>
                <div className="drawer-grid drawer-grid--3">
                  <div className="field">
                    <label htmlFor={`mat-${mat.id}-price`} className="field__label">
                      1 kg Price
                    </label>
                    <div className="input-affix">
                      <input
                        id={`mat-${mat.id}-price`}
                        type="number"
                        min="0"
                        step="25"
                        className="text-input text-input--num"
                        value={mat.pricePerKg}
                        onChange={(e) => updateMaterial(mat.id, 'pricePerKg', e.target.value)}
                      />
                      <span className="input-affix__unit">₺</span>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor={`mat-${mat.id}-watts`} className="field__label">
                      Avg Draw
                    </label>
                    <div className="input-affix">
                      <input
                        id={`mat-${mat.id}-watts`}
                        type="number"
                        min="0"
                        step="10"
                        className="text-input text-input--num"
                        value={mat.avgWatts}
                        onChange={(e) => updateMaterial(mat.id, 'avgWatts', e.target.value)}
                      />
                      <span className="input-affix__unit">W</span>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor={`mat-${mat.id}-waste`} className="field__label">
                      Waste Buffer
                    </label>
                    <div className="input-affix">
                      <input
                        id={`mat-${mat.id}-waste`}
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        className="text-input text-input--num"
                        value={mat.wastePercent}
                        onChange={(e) => updateMaterial(mat.id, 'wastePercent', e.target.value)}
                      />
                      <span className="input-affix__unit">%</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* Service Fees & Rounding */}
          <section className="drawer-section">
            <div className="drawer-section__head">
              <Wrench size={15} aria-hidden="true" />
              <h2>Service Fees &amp; Quote Rules</h2>
            </div>

            <div className="drawer-grid">
              {[
                ['modelEditingQuick', 'Model Edit — Quick'],
                ['modelEditingStandard', 'Model Edit — Standard'],
                ['modelEditingHeavy', 'Model Edit — Heavy'],
                ['stlConversion', '.stl Conversion'],
                ['modelCut', 'Model Cut / Split'],
                ['connectionProfileDesign', 'Connection Profile'],
                ['gluing', 'Gluing / Assembly'],
                ['extraPlate', 'Extra Plate Swap'],
                ['amsHandling', 'AMS Multi-Color Fee'],
                ['customSpoolSharedFee', 'Shared Spool Fee'],
              ].map(([key, label]) => (
                <div key={key} className="field">
                  <label htmlFor={`srv-${key}`} className="field__label">
                    {label}
                  </label>
                  <div className="input-affix">
                    <input
                      id={`srv-${key}`}
                      type="number"
                      min="0"
                      step="10"
                      className="text-input text-input--num"
                      value={rates.services[key]}
                      onChange={(e) => updateService(key, e.target.value)}
                    />
                    <span className="input-affix__unit">₺</span>
                  </div>
                </div>
              ))}

              <div className="field">
                <label htmlFor="rate-setup-fee" className="field__label">
                  Setup &amp; Handling / Job
                </label>
                <div className="input-affix">
                  <input
                    id="rate-setup-fee"
                    type="number"
                    min="0"
                    step="25"
                    className="text-input text-input--num"
                    value={rates.jobSetupFee}
                    onChange={(e) => updateTop('jobSetupFee', e.target.value)}
                  />
                  <span className="input-affix__unit">₺</span>
                </div>
              </div>

              <div className="field">
                <label htmlFor="rate-min-job" className="field__label">
                  Minimum Job Fee
                </label>
                <div className="input-affix">
                  <input
                    id="rate-min-job"
                    type="number"
                    min="0"
                    step="10"
                    className="text-input text-input--num"
                    value={rates.minimumJobPrice}
                    onChange={(e) => updateTop('minimumJobPrice', e.target.value)}
                  />
                  <span className="input-affix__unit">₺</span>
                </div>
              </div>

              <div className="field field--full">
                <span className="field__label">Price Rounding</span>
                <div className="rounding-pills">
                  {ROUNDING_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`mini-pill ${rates.roundingStep === opt.value ? 'is-active' : ''}`}
                      onClick={() => updateTop('roundingStep', opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="drawer__footer">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onResetDefaults}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Reset A1 İzmir Defaults
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => dialogRef.current?.close()}
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default RatesDrawer;
