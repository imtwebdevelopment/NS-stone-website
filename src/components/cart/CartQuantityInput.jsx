import React, { useEffect, useState } from 'react';

export default function CartQuantityInput({
  value,
  onChange,
  ariaLabel = 'Quantity',
  className = ''
}) {
  const [draft, setDraft] = useState(String(value ?? ''));

  useEffect(() => {
    setDraft(String(value ?? ''));
  }, [value]);

  const handleChange = e => {
    const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    setDraft(digits);
    if (!digits) return;
    const parsed = Number(digits);
    if (!Number.isSafeInteger(parsed) || parsed < 1) return;
    if (parsed !== Number(value)) {
      onChange?.(parsed);
    }
  };

  const handleBlur = () => {
    if (!draft) {
      setDraft(String(value ?? ''));
      return;
    }
    const parsed = Number(draft);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      setDraft(String(value ?? ''));
      return;
    }
    if (parsed !== Number(value)) {
      const accepted = onChange?.(parsed);
      if (accepted === false) {
        setDraft(String(value ?? ''));
      }
    }
  };

  const handleKeyDown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDraft(String(value ?? ''));
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={draft}
      onChange={handleChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onFocus={e => e.target.select()}
      aria-label={ariaLabel}
      title="Type quantity"
      className={className}
    />
  );
}
