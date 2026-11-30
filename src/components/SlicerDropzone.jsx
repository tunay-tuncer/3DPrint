import { useRef, useState } from 'react';
import { CheckCircle2, FileCode2, Upload, AlertCircle, X } from 'lucide-react';
import { parseSlicerFile } from '../utils/slicerParser';

const SlicerDropzone = ({ onParsed }) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: string }

  const handleFile = async (file) => {
    if (!file) return;
    try {
      const data = await parseSlicerFile(file);
      onParsed(data);
      const summaryParts = [];
      if (data.filamentGrams > 0) summaryParts.push(`${data.filamentGrams}g`);
      if (data.printHours > 0 || data.printMinutes > 0) {
        summaryParts.push(`${data.printHours}h ${data.printMinutes}m`);
      }
      if (data.material) summaryParts.push(data.material.toUpperCase());
      if (data.plateCount > 1) summaryParts.push(`${data.plateCount} plates`);

      setStatus({
        type: 'success',
        message: `Loaded ${data.fileName} (${summaryParts.join(' · ')})`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.message || 'Failed to parse slicer file.',
      });
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  return (
    <div className="dropzone-wrapper">
      <div
        className={`dropzone ${isDragging ? 'dropzone--active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".gcode,.gco,.g,.3mf"
          className="sr-only"
          onChange={handleInputChange}
          id="slicer-file-input"
        />

        <div className="dropzone__left">
          <div className="dropzone__icon">
            <FileCode2 size={18} aria-hidden="true" />
          </div>
          <div>
            <p className="dropzone__title">Auto-fill from Bambu Studio</p>
            <p className="dropzone__hint">
              Drop a <code>.gcode</code> or sliced <code>.gcode.3mf</code> file to import weight, time &amp; plates
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={14} aria-hidden="true" />
          Browse file
        </button>
      </div>

      {status && (
        <div
          className={`dropzone-feedback dropzone-feedback--${status.type}`}
          role="status"
          aria-live="polite"
        >
          {status.type === 'success' ? (
            <CheckCircle2 size={15} aria-hidden="true" />
          ) : (
            <AlertCircle size={15} aria-hidden="true" />
          )}
          <span>{status.message}</span>
          <button
            type="button"
            className="dropzone-feedback__close"
            onClick={() => setStatus(null)}
            aria-label="Dismiss message"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

export default SlicerDropzone;
