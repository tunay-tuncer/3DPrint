/**
 * Client-side parser for Bambu Studio / OrcaSlicer / PrusaSlicer / Cura
 * `.gcode` and `.3mf` / `.gcode.3mf` files.
 * Zero external dependencies — uses native DecompressionStream for ZIP (.3mf).
 */

function parseTimeStringToSeconds(raw) {
  if (!raw) return 0;
  const text = String(raw).trim();

  // Pure numeric seconds (e.g. ";TIME:5420" or XML prediction="5420")
  if (/^\d+(\.\d+)?$/.test(text)) {
    return Math.round(Number(text));
  }

  let seconds = 0;
  const dMatch = text.match(/(\d+)\s*d/i);
  const hMatch = text.match(/(\d+)\s*h/i);
  const mMatch = text.match(/(\d+)\s*m(?!s)/i);
  const sMatch = text.match(/(\d+)\s*s/i);

  if (dMatch) seconds += Number(dMatch[1]) * 86400;
  if (hMatch) seconds += Number(hMatch[1]) * 3600;
  if (mMatch) seconds += Number(mMatch[1]) * 60;
  if (sMatch) seconds += Number(sMatch[1]);

  return seconds;
}

function secondsToHoursMinutes(totalSeconds) {
  const totalMinutes = Math.max(0, Math.round(totalSeconds / 60));
  return {
    printHours: Math.floor(totalMinutes / 60),
    printMinutes: totalMinutes % 60,
  };
}

function detectMaterial(text) {
  if (!text) return null;
  if (/\bPETG\b/i.test(text)) return 'petg';
  if (/\bPLA\b/i.test(text)) return 'pla';
  return null;
}

function parseGcodeText(text) {
  // Sample header + footer (slicers store metadata at top or bottom of gcode)
  const head = text.slice(0, 32000);
  const tail = text.length > 32000 ? text.slice(-32000) : '';
  const sample = `${head}\n${tail}`;

  let filamentGrams = 0;
  let totalSeconds = 0;
  let material = null;
  let multiColor = false;

  // Bambu Studio / OrcaSlicer / PrusaSlicer total filament weight (g)
  const totalWeightMatch =
    sample.match(/;\s*total filament weight\s*\[g\]\s*[:=]\s*([0-9.,\s]+)/i) ||
    sample.match(/;\s*filament used\s*\[g\]\s*[:=]\s*([0-9.,\s]+)/i);

  if (totalWeightMatch) {
    const nums = totalWeightMatch[1]
      .split(/[,\s]+/)
      .map((n) => parseFloat(n))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (nums.length > 0) {
      filamentGrams = nums.reduce((a, b) => a + b, 0);
      if (nums.length > 1) multiColor = true;
    }
  }

  // Fallback for Cura ";Filament used: 12.34m" (approx 2.98g/m for 1.75mm PLA)
  if (filamentGrams === 0) {
    const curaMeters = sample.match(/;\s*Filament used:\s*([0-9.]+)\s*m/i);
    if (curaMeters) {
      filamentGrams = parseFloat(curaMeters[1]) * 2.98;
    }
  }

  // Estimated print time
  const timeMatch =
    sample.match(/;\s*total estimated time\s*[:=]\s*([^\r\n;]+)/i) ||
    sample.match(/;\s*estimated printing time[^:=]*[:=]\s*([^\r\n;]+)/i) ||
    sample.match(/;\s*model printing time\s*[:=]\s*([^\r\n;]+)/i) ||
    sample.match(/;\s*TIME\s*:\s*(\d+)/i);

  if (timeMatch) {
    totalSeconds = parseTimeStringToSeconds(timeMatch[1]);
  }

  // Material type
  const matMatch = sample.match(/;\s*filament_type\s*=\s*([^\r\n]+)/i);
  if (matMatch) {
    material = detectMaterial(matMatch[1]);
    const types = matMatch[1].split(/[;,]/).filter((s) => s.trim().length > 0);
    if (types.length > 1) {
      // Check if multiple colors/slots actually used
      const colorChanges = sample.match(/;\s*total filament change\s*=\s*(\d+)/i);
      if (colorChanges && Number(colorChanges[1]) > 0) multiColor = true;
    }
  }

  const flushChanges = sample.match(/;\s*total filament change\s*=\s*(\d+)/i);
  if (flushChanges && Number(flushChanges[1]) > 0) {
    multiColor = true;
  }

  if (filamentGrams <= 0 && totalSeconds <= 0) {
    return null;
  }

  const { printHours, printMinutes } = secondsToHoursMinutes(totalSeconds);
  return {
    filamentGrams: Math.round(filamentGrams * 10) / 10,
    printHours,
    printMinutes,
    material,
    plateCount: 1,
    multiColor,
  };
}

function parseBambuSliceInfoXml(xmlText) {
  let totalGrams = 0;
  let totalSeconds = 0;
  let material = null;
  const usedFilamentIds = new Set();

  // Extract plate blocks if present
  const plateBlocks = [...xmlText.matchAll(/<plate\b[^>]*>([\s\S]*?)<\/plate>/gi)];
  const blocks = plateBlocks.length > 0 ? plateBlocks.map((m) => m[1]) : [xmlText];
  const plateCount = Math.max(1, plateBlocks.length);

  for (const block of blocks) {
    const weightMatch = block.match(/<metadata\s+key="weight"\s+value="([^"]+)"/i);
    if (weightMatch) {
      const w = parseFloat(weightMatch[1]);
      if (Number.isFinite(w) && w > 0) totalGrams += w;
    }

    const predMatch = block.match(/<metadata\s+key="prediction"\s+value="([^"]+)"/i);
    if (predMatch) {
      totalSeconds += parseTimeStringToSeconds(predMatch[1]);
    }

    // Individual filament tags inside plate
    const filamentTags = [...block.matchAll(/<filament\b([^>]+)\/?>/gi)];
    for (const tag of filamentTags) {
      const attrs = tag[1];
      const idMatch = attrs.match(/id="([^"]+)"/i);
      const typeMatch = attrs.match(/type="([^"]+)"/i);
      const usedGMatch = attrs.match(/used_g="([^"]+)"/i);

      if (typeMatch && !material) {
        material = detectMaterial(typeMatch[1]);
      }

      const usedG = usedGMatch ? parseFloat(usedGMatch[1]) : 0;
      if (idMatch && usedG > 0) {
        usedFilamentIds.add(idMatch[1]);
      }
    }
  }

  // If plate-level weight wasn't found, sum filament used_g directly
  if (totalGrams === 0) {
    const usedMatches = [...xmlText.matchAll(/used_g="([0-9.]+)"/gi)];
    for (const m of usedMatches) {
      const val = parseFloat(m[1]);
      if (Number.isFinite(val)) totalGrams += val;
    }
  }

  if (totalGrams <= 0 && totalSeconds <= 0) {
    return null;
  }

  const { printHours, printMinutes } = secondsToHoursMinutes(totalSeconds);
  return {
    filamentGrams: Math.round(totalGrams * 10) / 10,
    printHours,
    printMinutes,
    material,
    plateCount,
    multiColor: usedFilamentIds.size > 1,
  };
}

async function inflateRawBytes(compressedBytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser does not support DecompressionStream for .3mf files.');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressedBytes);
  writer.close();
  const ab = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(ab);
}

async function extractZipEntries(buffer, matcher) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');

  // Locate End of Central Directory (EOCD) signature 0x06054b50
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid .3mf archive.');
  }

  const cdEntryCount = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);

  const results = [];
  for (let i = 0; i < cdEntryCount; i++) {
    if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) {
      break;
    }
    const compressionMethod = view.getUint16(cdOffset + 10, true);
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const fileName = decoder.decode(
      bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen)
    );
    cdOffset += 46 + nameLen + extraLen + commentLen;

    if (!matcher(fileName)) continue;

    // Read Local File Header to locate data start
    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compressedSize);

    let fileBytes;
    if (compressionMethod === 0) {
      fileBytes = rawSlice;
    } else if (compressionMethod === 8) {
      fileBytes = await inflateRawBytes(rawSlice);
    } else {
      continue;
    }

    results.push({
      name: fileName,
      text: decoder.decode(fileBytes),
    });
  }

  return results;
}

export async function parseSlicerFile(file) {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.gcode') || lowerName.endsWith('.gco') || lowerName.endsWith('.g')) {
    const text = await file.text();
    const parsed = parseGcodeText(text);
    if (!parsed) {
      throw new Error('Could not find print time or filament metadata in this .gcode file.');
    }
    return {
      ...parsed,
      fileName: file.name,
      projectTitle: file.name.replace(/\.(gcode|gco|g)$/i, '').replace(/[_-]+/g, ' '),
    };
  }

  if (lowerName.endsWith('.3mf')) {
    const buffer = await file.arrayBuffer();

    // 1. Prefer Bambu Studio / OrcaSlicer slice_info.config
    const xmlEntries = await extractZipEntries(buffer, (name) =>
      /(^|\/)slice_info\.config$/i.test(name)
    );

    if (xmlEntries.length > 0) {
      const parsed = parseBambuSliceInfoXml(xmlEntries[0].text);
      if (parsed) {
        return {
          ...parsed,
          fileName: file.name,
          projectTitle: file.name
            .replace(/\.gcode\.3mf$/i, '')
            .replace(/\.3mf$/i, '')
            .replace(/[_-]+/g, ' '),
        };
      }
    }

    // 2. Fallback: embedded plate gcode files inside .gcode.3mf
    const gcodeEntries = await extractZipEntries(buffer, (name) =>
      /\.gcode$/i.test(name)
    );

    if (gcodeEntries.length > 0) {
      let totalGrams = 0;
      let totalSeconds = 0;
      let material = null;
      let multiColor = false;

      for (const entry of gcodeEntries) {
        const parsed = parseGcodeText(entry.text);
        if (parsed) {
          totalGrams += parsed.filamentGrams;
          totalSeconds += parsed.printHours * 3600 + parsed.printMinutes * 60;
          if (!material && parsed.material) material = parsed.material;
          if (parsed.multiColor) multiColor = true;
        }
      }

      if (totalGrams > 0 || totalSeconds > 0) {
        const { printHours, printMinutes } = secondsToHoursMinutes(totalSeconds);
        return {
          filamentGrams: Math.round(totalGrams * 10) / 10,
          printHours,
          printMinutes,
          material,
          plateCount: gcodeEntries.length,
          multiColor,
          fileName: file.name,
          projectTitle: file.name
            .replace(/\.gcode\.3mf$/i, '')
            .replace(/\.3mf$/i, '')
            .replace(/[_-]+/g, ' '),
        };
      }
    }

    throw new Error(
      'This .3mf file has no sliced print data. Export as ".gcode.3mf" (Export Plate Sliced File) from Bambu Studio.'
    );
  }

  throw new Error('Please drop a .gcode or sliced .gcode.3mf file from Bambu Studio.');
}
