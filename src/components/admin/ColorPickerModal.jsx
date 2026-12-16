import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Red', hex: '#DC2626' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Yellow', hex: '#EAB308' },
  { name: 'Orange', hex: '#EA580C' },
  { name: 'Grey', hex: '#6B7280' },
  { name: 'Brown', hex: '#78350F' },
  { name: 'Beige', hex: '#D6D3D1' }
];

export default function ColorPickerModal({ isOpen, initialColor = '#000000', initialName = '', onCancel, onApply }) {
  const [tempHex, setTempHex] = useState(initialColor || '#000000');
  const [tempName, setTempName] = useState(initialName || '');

  useEffect(() => {
    if (isOpen) {
      setTempHex(initialColor || '#000000');
      setTempName(initialName || '');
    }
  }, [isOpen, initialColor, initialName]);

  if (!isOpen) return null;

  const handlePresetClick = preset => {
    setTempHex(preset.hex);
    setTempName(preset.name);
  };

  const handleHexChange = val => {
    setTempHex(val);
    const matched = PRESET_COLORS.find(p => p.hex.toLowerCase() === val.trim().toLowerCase());
    if (matched) {
      setTempName(matched.name);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-2xl border border-[#E5E5E5] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#222222] text-white flex items-center justify-between">
          <h4 className="font-headline font-bold text-sm text-[#FFD000]">
            Select Variant Colour
          </h4>
          <button
            type="button"
            onClick={onCancel}
            className="text-neutral-300 hover:text-white cursor-pointer p-1"
            aria-label="Close colour picker"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {/* Live Preview + Native Spectrum */}
          <div className="flex items-center gap-3">
            <div
              className="w-14 h-14 rounded-xl border border-[#E5E5E5] shadow-inner flex-shrink-0"
              style={{ backgroundColor: tempHex }}
            />
            <div className="flex-1 space-y-1.5">
              <label className="block text-[11px] font-bold text-[#222222] uppercase tracking-wider">
                Colour Spectrum
              </label>
              <input
                type="color"
                value={/^#[0-9A-Fa-f]{6}$/.test(tempHex) ? tempHex : '#000000'}
                onChange={e => handleHexChange(e.target.value.toUpperCase())}
                className="w-full h-9 rounded-lg border border-[#E5E5E5] cursor-pointer p-0.5 bg-white"
              />
            </div>
          </div>

          {/* HEX & Colour Name Inputs */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#666666] mb-1">
                HEX Code
              </label>
              <input
                type="text"
                value={tempHex}
                onChange={e => handleHexChange(e.target.value.toUpperCase())}
                placeholder="#000000"
                className="hr-input text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#666666] mb-1">
                Colour Name
              </label>
              <input
                type="text"
                value={tempName}
                onChange={e => setTempName(e.target.value)}
                placeholder="e.g. Black"
                className="hr-input text-xs"
              />
            </div>
          </div>

          {/* Preset Swatches */}
          <div>
            <label className="block text-[11px] font-bold text-[#222222] uppercase tracking-wider mb-2">
              Preset Colours
            </label>
            <div className="grid grid-cols-5 gap-2">
              {PRESET_COLORS.map(preset => {
                const isSelected = tempHex.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    title={preset.name}
                    className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#2F941B] bg-emerald-50'
                        : 'border-[#E5E5E5] hover:border-[#CCCCCC]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-neutral-300 shadow-2xs"
                      style={{ backgroundColor: preset.hex }}
                    />
                    <span className="text-[10px] font-medium text-[#222222] truncate w-full text-center">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-4 py-3 bg-[#F7F7F7] border-t border-[#E5E5E5] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply(tempHex, tempName)}
            className="btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>OK / Apply Colour</span>
          </button>
        </div>
      </div>
    </div>
  );
}
