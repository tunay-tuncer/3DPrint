import { History, RotateCcw, SlidersHorizontal } from 'lucide-react';
import logo from '../assets/logoYellow.png';

const Header = ({
  printerName,
  locationLabel,
  historyCount,
  onOpenRates,
  onOpenHistory,
  onReset,
}) => {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="brand">
          <div className="brand__logo-wrap">
            <img src={logo} alt="Cadance 3D Print logo" className="brand__logo" />
          </div>
          <div className="brand__text">
            <div className="brand__title-row">
              <h1 className="brand__title">Cadance 3D</h1>
              <span className="machine-badge">
                <span className="machine-badge__dot" aria-hidden="true" />
                {printerName} · {locationLabel}
              </span>
            </div>
            <p className="brand__subtitle">Personal Print Quote &amp; Cost Calculator</p>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onOpenHistory}
            aria-label="Open saved quotes history"
          >
            <History size={16} aria-hidden="true" />
            <span className="btn__label">History</span>
            {historyCount > 0 && <span className="count-pill">{historyCount}</span>}
          </button>

          <button
            type="button"
            className="btn btn--secondary"
            onClick={onOpenRates}
            aria-label="Configure machine and material rates"
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span className="btn__label">Machine &amp; Rates</span>
          </button>

          <button
            type="button"
            className="btn btn--icon"
            onClick={onReset}
            title="Reset current quote"
            aria-label="Reset current quote"
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
