import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tag, Check, Loader2, Lock } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

export default function CouponSection({ onNavigateToLogin, redirectPath = '/cart' }) {
  const {
    cartSubtotal,
    couponCode,
    couponDiscount,
    availableCoupons,
    couponsLoading,
    refreshCoupons,
    applyCoupon,
    removeCoupon
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState('');
  const [applyingCode, setApplyingCode] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '', requiresAuth: false });

  useEffect(() => {
    refreshCoupons();
  }, []);

  const handleLoginRedirect = () => {
    if (onNavigateToLogin) onNavigateToLogin();
    navigate(`/login?redirect=${encodeURIComponent(redirectPath)}`);
  };

  const handleApply = async code => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;

    if (!isAuthenticated) {
      setFeedback({
        type: 'error',
        requiresAuth: true,
        text: 'Please log in or register to apply coupons.'
      });
      return;
    }

    setApplyingCode(clean);
    setFeedback({ type: '', text: '', requiresAuth: false });
    const res = await applyCoupon(clean);
    setApplyingCode('');

    if (res.success) {
      setInputCode('');
      setFeedback({
        type: 'success',
        requiresAuth: false,
        text: res.message || `Coupon ${clean} applied!`
      });
    } else {
      setFeedback({
        type: 'error',
        requiresAuth: Boolean(res.requiresAuth),
        text: res.message || 'Could not apply coupon.'
      });
    }
  };

  const handleFormSubmit = e => {
    e.preventDefault();
    handleApply(inputCode);
  };

  const handleRemove = () => {
    removeCoupon();
    setFeedback({ type: '', text: '', requiresAuth: false });
  };

  const getDiscountLabel = coupon => {
    if (coupon.discountType === 'percentage') {
      const cap = coupon.maxDiscount
        ? ` (up to ₹${Number(coupon.maxDiscount).toLocaleString('en-IN')})`
        : '';
      return `${coupon.discountValue}% OFF${cap}`;
    }
    return `FLAT ₹${Number(coupon.discountValue).toLocaleString('en-IN')} OFF`;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-800 flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-[#167333]" />
          <span>Coupons &amp; Offers</span>
        </span>
        {!isAuthenticated && (
          <button
            type="button"
            onClick={handleLoginRedirect}
            className="text-[11px] font-semibold text-[#167333] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Lock className="w-3 h-3" />
            <span>Login to apply</span>
          </button>
        )}
      </div>

      {/* Applied Coupon Banner */}
      {couponCode ? (
        <div className="flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
          <div className="flex items-center gap-1.5 min-w-0">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="truncate">
              <span className="font-bold font-mono">{couponCode}</span>
              <span className="ml-1.5 text-emerald-700">
                saved ₹{Number(couponDiscount || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="text-xs text-rose-600 font-semibold hover:underline cursor-pointer shrink-0 ml-2"
          >
            Remove
          </button>
        </div>
      ) : (
        <form onSubmit={handleFormSubmit} className="flex gap-2">
          <input
            type="text"
            value={inputCode}
            onChange={e => setInputCode(e.target.value.toUpperCase())}
            placeholder="Enter coupon code"
            className="flex-1 min-w-0 bg-white uppercase font-mono px-3 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#167333]"
          />
          <button
            type="submit"
            disabled={Boolean(applyingCode) || !inputCode.trim()}
            className="px-4 py-2 bg-[#167333] text-white rounded-xl font-bold text-xs hover:bg-[#125C29] transition-colors cursor-pointer disabled:opacity-50"
          >
            {applyingCode && applyingCode === inputCode.trim().toUpperCase() ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              'Apply'
            )}
          </button>
        </form>
      )}

      {/* Feedback / Login Prompt */}
      {feedback.text && (
        <div
          className={`text-[11px] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          {feedback.requiresAuth && (
            <button
              type="button"
              onClick={handleLoginRedirect}
              className="font-bold underline text-[#167333] shrink-0 cursor-pointer"
            >
              Login / Register
            </button>
          )}
        </div>
      )}

      {/* Available Coupons List */}
      {couponsLoading ? (
        <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 py-1">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Loading available coupons...</span>
        </div>
      ) : availableCoupons.length > 0 ? (
        <div className="space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
          {availableCoupons.map(coupon => {
            const minAmount = Number(coupon.minOrderAmount) || 0;
            const eligible = cartSubtotal >= minAmount;
            const isSelected = couponCode === coupon.code;
            const amountNeeded = Math.max(0, minAmount - cartSubtotal);

            return (
              <div
                key={coupon._id || coupon.code}
                className={`rounded-xl border p-2.5 transition-colors ${
                  isSelected
                    ? 'border-[#167333] bg-emerald-50/60'
                    : eligible
                      ? 'border-neutral-200 bg-white hover:border-[#167333]/60'
                      : 'border-dashed border-neutral-200 bg-neutral-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-[#167333] border border-emerald-200">
                        {coupon.code}
                      </span>
                      <span className="text-[11px] font-bold text-[#111827]">
                        {getDiscountLabel(coupon)}
                      </span>
                    </div>
                    {(coupon.title || coupon.description) && (
                      <p className="text-[11px] text-neutral-600 mt-1 leading-snug">
                        {coupon.title || coupon.description}
                      </p>
                    )}
                    <p className="text-[10.5px] mt-1 font-medium text-neutral-500">
                      {minAmount > 0 ? `Min order ₹${minAmount.toLocaleString('en-IN')}` : 'No minimum order'}
                      {!eligible && amountNeeded > 0 && (
                        <span className="text-amber-700 font-semibold">
                          {' '}· Add ₹{Math.ceil(amountNeeded).toLocaleString('en-IN')} more
                        </span>
                      )}
                    </p>
                  </div>

                  {isSelected ? (
                    <button
                      type="button"
                      onClick={handleRemove}
                      className="text-[11px] font-bold text-rose-600 hover:underline shrink-0 cursor-pointer pt-0.5"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(applyingCode) || (isAuthenticated && !eligible)}
                      onClick={() => handleApply(coupon.code)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 transition-colors cursor-pointer ${
                        !isAuthenticated
                          ? 'bg-neutral-100 text-[#167333] border border-neutral-200 hover:bg-emerald-50'
                          : eligible
                            ? 'bg-[#167333] text-white hover:bg-[#125C29]'
                            : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                      }`}
                    >
                      {applyingCode === coupon.code ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : !isAuthenticated ? (
                        'Login'
                      ) : (
                        'Select'
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
