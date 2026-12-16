import React, { useState, useEffect } from 'react';
import { X, MapPin, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useLocationContext } from '../../context/LocationContext';

export default function LocationModal() {
  const {
    location,
    checkAndSetPincode,
    isLocationModalOpen,
    setIsLocationModalOpen
  } = useLocationContext();

  const [pincodeInput, setPincodeInput] = useState(location?.pincode || '');
  const [checking, setChecking] = useState(false);
  const [statusResult, setStatusResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isLocationModalOpen) {
      setPincodeInput(location?.pincode || '');
      setStatusResult(null);
      setError('');
    }
  }, [isLocationModalOpen, location?.pincode]);

  if (!isLocationModalOpen) return null;

  const handleSubmit = async e => {
    e.preventDefault();
    const clean = pincodeInput.trim();
    if (!/^[1-9][0-9]{5}$/.test(clean)) {
      setError('Please enter a valid 6-digit Indian pincode.');
      setStatusResult(null);
      return;
    }

    setChecking(true);
    setError('');
    setStatusResult(null);
    try {
      const result = await checkAndSetPincode(clean);
      setStatusResult(result);
    } catch (err) {
      setError(err.message || 'Unable to verify pincode availability.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={() => setIsLocationModalOpen(false)}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl p-6 sm:p-7 border border-neutral-200 shadow-2xl relative space-y-4"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setIsLocationModalOpen(false)}
          className="absolute top-4 right-4 p-1.5 text-neutral-400 hover:text-black rounded-lg transition-colors cursor-pointer"
          aria-label="Close delivery location modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-['Manrope'] font-bold text-lg text-[#111111]">
              Delivery Location
            </h3>
            <p className="font-['Inter'] text-xs text-neutral-500">
              Enter your pincode to check delivery time and service availability.
            </p>
          </div>
        </div>

        {location?.pincode && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#f8f8f7] border border-neutral-200 text-xs flex items-center justify-between">
            <span className="text-neutral-500">Current Location:</span>
            <span className="font-semibold text-[#111111]">
              {location.city ? `${location.city} · ` : ''}{location.pincode}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 pt-1">
          <div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pincodeInput}
              onChange={e => {
                setPincodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              placeholder="Enter New Pincode (6-digit Indian pincode)"
              className="w-full h-11 px-4 rounded-xl border border-neutral-300 bg-[#f9f9f7] text-sm font-mono font-semibold text-[#111111] focus:outline-none focus:border-black focus:bg-white transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={checking}
            className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-['Manrope'] font-semibold text-sm rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Updating Location...</span>
              </>
            ) : (
              <span>Update Location</span>
            )}
          </button>
        </form>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {statusResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs space-y-1 ${
              statusResult.serviceable
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {statusResult.serviceable ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              )}
              <span>
                {statusResult.serviceable
                  ? `${statusResult.estimatedDelivery} — ${statusResult.city}, ${statusResult.state} (${statusResult.pincode})`
                  : 'Currently unavailable at your location.'}
              </span>
            </div>
            {statusResult.serviceable && statusResult.deliveryMessage && (
              <p className="text-[11px] text-emerald-700 pl-6">
                {statusResult.deliveryMessage}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
