import React, { useState, useEffect, useRef } from 'react';
import { X, MapPin, LocateFixed, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useLocationContext } from '../../context/LocationContext';

const extractIndianPincode = value => {
  const match = String(value || '').match(/\b([1-9][0-9]{5})\b/);
  return match ? match[1] : '';
};

const reverseGeocodePincode = async (latitude, longitude) => {
  // Primary: OpenStreetMap Nominatim
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = await res.json();
      const pin = extractIndianPincode(data?.address?.postcode || data?.display_name);
      if (pin) return pin;
    }
  } catch {
    // Fall through to secondary geocoder
  }

  // Fallback: BigDataCloud free client reverse-geocode
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`
    );
    if (res.ok) {
      const data = await res.json();
      const pin = extractIndianPincode(data?.postcode);
      if (pin) return pin;
    }
  } catch {
    // Ignore fallback error
  }

  return '';
};

export default function LocationModal() {
  const {
    location,
    checkAndSetPincode,
    isLocationModalOpen,
    setIsLocationModalOpen
  } = useLocationContext();

  const [pincodeInput, setPincodeInput] = useState(location?.pincode || '');
  const [checking, setChecking] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [statusResult, setStatusResult] = useState(null);
  const [error, setError] = useState('');
  const autoCloseTimerRef = useRef(null);

  useEffect(() => {
    if (isLocationModalOpen) {
      setPincodeInput(location?.pincode || '');
      setStatusResult(null);
      setError('');
    }
    return () => {
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
    };
  }, [isLocationModalOpen, location?.pincode]);

  if (!isLocationModalOpen) return null;

  const verifyPincode = async clean => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    setChecking(true);
    setError('');
    setStatusResult(null);
    try {
      const result = await checkAndSetPincode(clean);
      setStatusResult(result);
      if (result?.serviceable) {
        autoCloseTimerRef.current = setTimeout(() => {
          setIsLocationModalOpen(false);
        }, 900);
      }
    } catch (err) {
      setError(err.message || 'Unable to verify pincode availability.');
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const clean = pincodeInput.trim();
    if (!/^[1-9][0-9]{5}$/.test(clean)) {
      setError('Please enter a valid 6-digit Indian pincode.');
      setStatusResult(null);
      return;
    }
    await verifyPincode(clean);
  };

  const handleFetchCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is not supported by your browser. Please enter your pincode manually.');
      return;
    }

    setDetecting(true);
    setError('');
    setStatusResult(null);

    navigator.geolocation.getCurrentPosition(
      async pos => {
        try {
          const { latitude, longitude } = pos.coords;
          const detectedPin = await reverseGeocodePincode(latitude, longitude);
          if (!detectedPin) {
            setError('Could not detect a 6-digit Indian pincode for your current location. Please enter it manually.');
            return;
          }
          setPincodeInput(detectedPin);
          await verifyPincode(detectedPin);
        } catch (err) {
          setError(err?.message || 'Unable to verify your detected location.');
        } finally {
          setDetecting(false);
        }
      },
      geoErr => {
        setDetecting(false);
        if (geoErr?.code === 1) {
          setError('Location permission denied. Please allow location access or enter your pincode manually.');
        } else if (geoErr?.code === 3) {
          setError('Location request timed out. Please try again or enter your pincode manually.');
        } else {
          setError('Unable to detect your current location. Please enter your pincode manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const isBusy = checking || detecting;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={() => setIsLocationModalOpen(false)}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl p-6 sm:p-7 border border-[#E5E7EB] shadow-2xl relative space-y-4"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setIsLocationModalOpen(false)}
          className="absolute top-4 right-4 p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer"
          aria-label="Close delivery location modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 pr-6">
          <div className="w-10 h-10 rounded-xl bg-[#E8F7EE] border border-[#BBF7D0] flex items-center justify-center text-[#167333] flex-shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-headline font-bold text-lg text-[#111827] leading-tight">
              Delivery Location
            </h3>
            <p className="font-body text-xs text-[#6B7280] mt-0.5">
              Detect your current location or enter your pincode manually.
            </p>
          </div>
        </div>

        {location?.pincode && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#F3F8FC] border border-[#C5DFF5] text-xs flex items-center justify-between">
            <span className="text-[#4B5563]">Current Location:</span>
            <span className="font-semibold text-[#111827]">
              {location.city ? `${location.city} · ` : ''}{location.pincode}
            </span>
          </div>
        )}

        {/* Option 1: Fetch Current Location */}
        <button
          type="button"
          disabled={isBusy}
          onClick={handleFetchCurrentLocation}
          className="w-full h-11 bg-[#F3F8FC] hover:bg-[#EAF3FA] border border-[#BFDBFE] text-[#0071CE] font-body font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {detecting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Detecting Current Location...</span>
            </>
          ) : (
            <>
              <LocateFixed className="w-4 h-4" />
              <span>Use Current Location</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-3">
          <div className="h-[1px] flex-1 bg-[#E5E7EB]" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Or enter manually
          </span>
          <div className="h-[1px] flex-1 bg-[#E5E7EB]" />
        </div>

        {/* Option 2: Manual Pincode Entry */}
        <form onSubmit={handleSubmit} className="space-y-3">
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
              className="w-full h-11 px-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] text-sm font-mono font-semibold text-[#111827] placeholder:font-sans placeholder:font-normal placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#167333] focus:bg-white transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full h-11 bg-[#167333] hover:bg-[#125C29] text-white font-body font-semibold text-sm rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
                ? 'bg-[#E8F7EE] border-[#BBF7D0] text-[#14532D]'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {statusResult.serviceable ? (
                <CheckCircle2 className="w-4 h-4 text-[#167333] flex-shrink-0" />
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
              <p className="text-[11px] text-[#167333] pl-6">
                {statusResult.deliveryMessage}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
