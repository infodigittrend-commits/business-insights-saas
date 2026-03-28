'use client';

import { useCallback, useState } from 'react';

interface FileUploadProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

export default function FileUpload({ onFile, disabled }: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File) => {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext !== 'xlsx' && ext !== 'csv') {
        alert('Please upload a .xlsx or .csv file only.');
        return;
      }
      setSelectedFile(file.name);
      onFile(file);
    },
    [onFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragOver(false);
      if (disabled) return;
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [disabled, handleFile]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset input value so same file can be re-selected
    e.target.value = '';
  };

  return (
    <div>
      <label htmlFor="file-input" style={{ display: 'block', cursor: disabled ? 'not-allowed' : 'pointer' }}>
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          style={{
            border: `2px dashed ${dragOver ? 'var(--accent)' : selectedFile ? 'var(--accent)' : 'var(--border)'}`,
            borderRadius: 'var(--radius)',
            padding: '2.5rem 1.5rem',
            textAlign: 'center',
            background: dragOver ? 'rgba(16,185,129,0.05)' : 'transparent',
            opacity: disabled ? 0.5 : 1,
            pointerEvents: disabled ? 'none' : 'auto',
          }}
        >
          {/* Icon */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '56px',
              height: '56px',
              background: selectedFile ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.05)',
              borderRadius: '12px',
              marginBottom: '1rem',
            }}
          >
            {selectedFile ? (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 12l2 2 4-4"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
              </svg>
            ) : (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M12 12V4M8 8l4-4 4 4"
                  stroke="var(--text-secondary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>

          {selectedFile ? (
            <>
              <p style={{ fontWeight: 600, color: 'var(--accent)', fontSize: '0.9375rem', marginBottom: '0.25rem' }}>
                {selectedFile}
              </p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                Click to choose a different file
              </p>
            </>
          ) : (
            <>
              <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9375rem', marginBottom: '0.375rem' }}>
                {dragOver ? 'Drop your file here' : 'Drag & drop your file here'}
              </p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                or click to browse
              </p>
              <span
                style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--border)',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  color: 'var(--text-secondary)',
                }}
              >
                .xlsx and .csv files only
              </span>
            </>
          )}
        </div>
      </label>
      <input
        id="file-input"
        type="file"
        accept=".xlsx,.csv"
        onChange={handleInputChange}
        disabled={disabled}
        style={{ display: 'none' }}
      />
    </div>
  );
}
