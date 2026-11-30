import { DESIGN_SERVICE_ITEMS, MODEL_EDITING_TIERS } from './defaults.js';

const toSafeNumber = (value, min = 0) => {
  if (value === '' || value === null || value === undefined) return 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(min, parsed);
};

export const formatTRY = (amount, decimals = 0) => {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe)} ₺`;
};

export const formatDuration = (totalHours) => {
  const totalMinutes = Math.round(totalHours * 60);
  if (totalMinutes <= 0) return '0m';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

export const formatDurationTR = (totalHours) => {
  const totalMinutes = Math.round(totalHours * 60);
  if (totalMinutes <= 0) return '0 dk';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} dk`;
  if (m === 0) return `${h} sa`;
  return `${h} sa ${m} dk`;
};

export function getMachineWearPerHour(rates) {
  const lifespan = Math.max(100, toSafeNumber(rates.printerLifespanHours, 100));
  const depreciation = toSafeNumber(rates.printerCost) / lifespan;
  const maintenance = toSafeNumber(rates.maintenancePerHour);
  return depreciation + maintenance;
}

export function calculatePrintQuote(project, rates) {
  const mat = rates.materials[project.material] || rates.materials.pla;
  const quantity = Math.max(1, Math.round(toSafeNumber(project.quantity, 1)));
  const plateCount = Math.max(1, Math.round(toSafeNumber(project.plateCount, 1)));

  const unitFilamentGrams = toSafeNumber(project.filamentGrams);
  const unitFlushGrams = project.multiColor ? toSafeNumber(project.flushGrams) : 0;
  const totalGrams = (unitFilamentGrams + unitFlushGrams) * quantity;

  const unitPrintHours =
    toSafeNumber(project.printHours) + toSafeNumber(project.printMinutes) / 60;
  const totalPrintHours = unitPrintHours * quantity;

  const customSpoolPriceOverride = toSafeNumber(project.customSpoolPrice);
  const effectiveSpoolPrice =
    project.customSpoolMode !== 'none' && customSpoolPriceOverride > 0
      ? customSpoolPriceOverride
      : toSafeNumber(mat.pricePerKg);

  const wasteMultiplier = 1 + toSafeNumber(mat.wastePercent) / 100;
  const effectiveGramsWithWaste = totalGrams * wasteMultiplier;

  // Material cost
  let filamentCost = 0;
  let customSpoolCost = 0;
  let fullSpoolsNeeded = 0;

  if (project.customSpoolMode === 'full') {
    fullSpoolsNeeded = Math.max(1, Math.ceil(Math.max(effectiveGramsWithWaste, 1) / 1000));
    customSpoolCost = fullSpoolsNeeded * effectiveSpoolPrice;
  } else {
    filamentCost = (effectiveGramsWithWaste / 1000) * effectiveSpoolPrice;
    if (project.customSpoolMode === 'shared') {
      customSpoolCost = toSafeNumber(rates.services.customSpoolSharedFee);
    }
  }

  // Electricity cost (İzmir residential kWh)
  const energyKwh = (toSafeNumber(mat.avgWatts) / 1000) * totalPrintHours;
  const electricityCost = energyKwh * toSafeNumber(rates.electricityRate);

  // Printer depreciation + maintenance (Bambu Lab A1 Combo)
  const machineWearPerHour = getMachineWearPerHour(rates);
  const machineWearCost = totalPrintHours * machineWearPerHour;

  // Services & add-ons
  const activeDesignServices = [];

  const resolvedEditTierId =
    project.modelEditingTier ||
    (project.services?.modelEditing ? 'quick' : 'none');
  const editTier = MODEL_EDITING_TIERS.find((t) => t.id === resolvedEditTierId);
  if (editTier && editTier.rateKey) {
    activeDesignServices.push({
      key: `modelEditing_${editTier.id}`,
      label: `Model Edit (${editTier.label})`,
      trLabel: editTier.trLabel,
      amount: toSafeNumber(rates.services[editTier.rateKey]),
    });
  }

  for (const item of DESIGN_SERVICE_ITEMS) {
    if (project.services?.[item.key]) {
      activeDesignServices.push({
        key: item.key,
        label: item.label,
        trLabel: item.trLabel,
        amount: toSafeNumber(rates.services[item.key]),
      });
    }
  }

  const designServicesTotal = activeDesignServices.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const gluingCost = project.services?.gluing
    ? toSafeNumber(rates.services.gluing) * quantity
    : 0;

  // Extra plates: first plate is included; every additional plate incurs swap/prep fee
  const totalPlates = plateCount * quantity;
  const extraPlateCount = Math.max(0, totalPlates - 1);
  const extraPlateFee = extraPlateCount * toSafeNumber(rates.services.extraPlate);

  const amsHandlingFee = project.multiColor
    ? toSafeNumber(rates.services.amsHandling)
    : 0;

  // One-time setup & handling fee (slicing, bed prep, support removal, handoff)
  const hasPrintWork = totalGrams > 0 || totalPrintHours > 0;
  const jobSetupFee = hasPrintWork ? toSafeNumber(rates.jobSetupFee) : 0;

  const servicesTotal =
    designServicesTotal + gluingCost + extraPlateFee + amsHandlingFee;

  // Hard production cost eligible for markup (pass-through spool cost gets 0% markup)
  const productionCost = filamentCost + electricityCost + machineWearCost;
  const trueCost = productionCost + customSpoolCost;

  const markupPercent = toSafeNumber(project.markupPercent);
  const priceMultiplier = 1 + markupPercent / 100;
  const printMarkupProfit = productionCost * (markupPercent / 100);

  const rawPrice = trueCost + printMarkupProfit + jobSetupFee + servicesTotal;
  const hasAnyInput =
    hasPrintWork ||
    servicesTotal > 0 ||
    project.customSpoolMode !== 'none';

  let suggestedPrice = 0;
  let minimumApplied = false;

  if (hasAnyInput) {
    const minPrice = toSafeNumber(rates.minimumJobPrice);
    let flooredPrice = rawPrice;
    if (rawPrice < minPrice) {
      flooredPrice = minPrice;
      minimumApplied = true;
    }

    const step = toSafeNumber(rates.roundingStep);
    if (step > 0) {
      suggestedPrice = Math.round(flooredPrice / step) * step;
      if (suggestedPrice < minPrice) {
        suggestedPrice = Math.ceil(minPrice / step) * step;
      }
    } else {
      suggestedPrice = Math.ceil(flooredPrice);
    }
  }

  const netProfit = Math.max(0, suggestedPrice - trueCost);
  const effectiveMarginPercent =
    suggestedPrice > 0 ? (netProfit / suggestedPrice) * 100 : 0;
  const perUnitPrice = quantity > 1 ? suggestedPrice / quantity : suggestedPrice;
  const profitPerPrintHour =
    totalPrintHours > 0 ? netProfit / totalPrintHours : 0;

  return {
    hasAnyInput,
    materialName: mat.name,
    quantity,
    plateCount,
    totalPlates,
    extraPlateCount,
    totalGrams,
    effectiveGramsWithWaste,
    totalPrintHours,
    energyKwh,
    machineWearPerHour,
    filamentCost,
    customSpoolCost,
    fullSpoolsNeeded,
    electricityCost,
    machineWearCost,
    designServicesTotal,
    activeDesignServices,
    gluingCost,
    extraPlateFee,
    amsHandlingFee,
    jobSetupFee,
    servicesTotal,
    productionCost,
    trueCost,
    priceMultiplier,
    printMarkupProfit,
    rawPrice,
    suggestedPrice,
    perUnitPrice,
    netProfit,
    effectiveMarginPercent,
    profitPerPrintHour,
    minimumApplied,
  };
}

export function formatCustomerQuote(project, quote, lang = 'tr') {
  const title = project.projectName.trim();

  if (lang === 'en') {
    const lines = [];
    lines.push(title ? `3D Print Quote — ${title}` : '3D Print Quote');
    lines.push('------------------------');
    lines.push(
      `• Material: ${quote.materialName}${project.multiColor ? ' (Multi-Color AMS)' : ''}`
    );
    if (quote.quantity > 1) {
      lines.push(`• Quantity: ${quote.quantity} pcs`);
    }
    if (quote.totalGrams > 0) {
      lines.push(`• Filament: ~${Math.round(quote.totalGrams)} g`);
    }
    if (quote.totalPrintHours > 0) {
      lines.push(`• Est. Print Time: ${formatDuration(quote.totalPrintHours)}`);
    }

    const extras = [];
    quote.activeDesignServices.forEach((s) => extras.push(s.label));
    if (project.services?.gluing) extras.push('Gluing / Assembly');
    if (project.customSpoolMode === 'full') extras.push('Includes dedicated spool');
    if (project.customSpoolMode === 'shared') extras.push('Custom color sourcing');

    if (extras.length > 0) {
      lines.push(`• Included: ${extras.join(', ')}`);
    }

    lines.push('------------------------');
    lines.push(`Total Price: ${formatTRY(quote.suggestedPrice)}`);
    if (quote.quantity > 1) {
      lines.push(`(${formatTRY(Math.round(quote.perUnitPrice))} / piece)`);
    }
    return lines.join('\n');
  }

  // Default: friendly Turkish quote ready for WhatsApp / Instagram DM
  const lines = [];
  lines.push(title ? `3D Baskı Fiyat Teklifi — ${title}` : '3D Baskı Fiyat Teklifi');
  lines.push('------------------------');
  lines.push(
    `• Malzeme: ${quote.materialName}${project.multiColor ? ' (Çok Renkli AMS)' : ''}`
  );
  if (quote.quantity > 1) {
    lines.push(`• Adet: ${quote.quantity} adet`);
  }
  if (quote.totalGrams > 0) {
    lines.push(`• Filament: ~${Math.round(quote.totalGrams)} g`);
  }
  if (quote.totalPrintHours > 0) {
    lines.push(`• Tahmini Baskı Süresi: ${formatDurationTR(quote.totalPrintHours)}`);
  }

  const extras = [];
  quote.activeDesignServices.forEach((s) => extras.push(s.trLabel));
  if (project.services?.gluing) extras.push('Yapıştırma / Montaj');
  if (project.customSpoolMode === 'full') extras.push('Özel makara dahil');
  if (project.customSpoolMode === 'shared') extras.push('Özel renk temini');

  if (extras.length > 0) {
    lines.push(`• Dahil İşlemler: ${extras.join(', ')}`);
  }

  lines.push('------------------------');
  lines.push(`Toplam Fiyat: ${formatTRY(quote.suggestedPrice)}`);
  if (quote.quantity > 1) {
    lines.push(`(Adet başı ${formatTRY(Math.round(quote.perUnitPrice))})`);
  }
  return lines.join('\n');
}
