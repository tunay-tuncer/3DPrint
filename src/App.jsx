import { useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import SlicerDropzone from './components/SlicerDropzone';
import PrintSpecsCard from './components/PrintSpecsCard';
import ServicesCard from './components/ServicesCard';
import QuoteSummary from './components/QuoteSummary';
import MobileQuoteBar from './components/MobileQuoteBar';
import RatesDrawer from './components/RatesDrawer';
import HistoryDrawer from './components/HistoryDrawer';
import {
  DEFAULT_PROJECT,
  DEFAULT_SHOP_RATES,
  STORAGE_KEYS,
} from './utils/defaults';
import { calculatePrintQuote } from './utils/pricing';

function loadStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function mergeRates(saved) {
  if (!saved || typeof saved !== 'object') return DEFAULT_SHOP_RATES;
  return {
    ...DEFAULT_SHOP_RATES,
    ...saved,
    materials: {
      pla: { ...DEFAULT_SHOP_RATES.materials.pla, ...(saved.materials?.pla || {}) },
      petg: { ...DEFAULT_SHOP_RATES.materials.petg, ...(saved.materials?.petg || {}) },
    },
    services: {
      ...DEFAULT_SHOP_RATES.services,
      ...(saved.services || {}),
    },
  };
}

function mergeProject(saved) {
  if (!saved || typeof saved !== 'object') return DEFAULT_PROJECT;
  const legacyEditTier =
    !saved.modelEditingTier && saved.services?.modelEditing ? 'quick' : undefined;
  return {
    ...DEFAULT_PROJECT,
    ...saved,
    modelEditingTier: saved.modelEditingTier || legacyEditTier || DEFAULT_PROJECT.modelEditingTier,
    services: {
      ...DEFAULT_PROJECT.services,
      ...(saved.services || {}),
    },
  };
}

function App() {
  const [rates, setRates] = useState(() =>
    mergeRates(loadStoredJson(STORAGE_KEYS.RATES, null))
  );
  const [project, setProject] = useState(() =>
    mergeProject(loadStoredJson(STORAGE_KEYS.PROJECT, null))
  );
  const [history, setHistory] = useState(() => {
    const loaded = loadStoredJson(STORAGE_KEYS.HISTORY, []);
    return Array.isArray(loaded) ? loaded : [];
  });

  const [isRatesOpen, setIsRatesOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Persist rates, draft, and history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RATES, JSON.stringify(rates));
    } catch {
      // Ignore storage quota errors
    }
  }, [rates]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROJECT, JSON.stringify(project));
    } catch {
      // Ignore storage quota errors
    }
  }, [project]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  // Pure derived quote calculation via useMemo (replaces legacy useEffect PriceCalculator)
  const quote = useMemo(
    () => calculatePrintQuote(project, rates),
    [project, rates]
  );

  const updateProject = (patch) => {
    setProject((prev) => ({ ...prev, ...patch }));
  };

  const handleParsedSlicerFile = (parsed) => {
    setProject((prev) => ({
      ...prev,
      projectName: prev.projectName.trim() ? prev.projectName : parsed.projectTitle || '',
      filamentGrams: parsed.filamentGrams > 0 ? String(parsed.filamentGrams) : prev.filamentGrams,
      printHours: parsed.printHours > 0 ? String(parsed.printHours) : '',
      printMinutes: parsed.printMinutes > 0 ? String(parsed.printMinutes) : '',
      material: parsed.material || prev.material,
      plateCount: Math.max(1, parsed.plateCount || 1),
      multiColor: Boolean(parsed.multiColor),
    }));
  };

  const handleResetProject = () => {
    setProject(DEFAULT_PROJECT);
  };

  const handleSaveQuote = () => {
    if (!quote.hasAnyInput) return;
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      project: { ...project, services: { ...project.services } },
      quote,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 30));
  };

  const handleLoadQuote = (savedProject) => {
    setProject(mergeProject(savedProject));
  };

  const handleDeleteQuote = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <>
      <Header
        printerName={rates.printerName}
        locationLabel={rates.locationLabel}
        historyCount={history.length}
        onOpenRates={() => setIsRatesOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onReset={handleResetProject}
      />

      <main className="workspace">
        <div className="workspace__inputs">
          <SlicerDropzone onParsed={handleParsedSlicerFile} />
          <PrintSpecsCard
            project={project}
            rates={rates}
            onChange={updateProject}
          />
          <ServicesCard
            project={project}
            rates={rates}
            onChange={updateProject}
          />
        </div>

        <QuoteSummary
          project={project}
          quote={quote}
          rates={rates}
          onMarkupChange={(markupPercent) => updateProject({ markupPercent })}
          onSaveQuote={handleSaveQuote}
        />
      </main>

      <MobileQuoteBar project={project} quote={quote} />

      <RatesDrawer
        isOpen={isRatesOpen}
        rates={rates}
        onUpdateRates={setRates}
        onResetDefaults={() => setRates(DEFAULT_SHOP_RATES)}
        onClose={() => setIsRatesOpen(false)}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        history={history}
        onLoadQuote={handleLoadQuote}
        onDeleteQuote={handleDeleteQuote}
        onClearHistory={handleClearHistory}
        onClose={() => setIsHistoryOpen(false)}
      />
    </>
  );
}

export default App;
