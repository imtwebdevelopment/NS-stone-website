import React, { useEffect, useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  Truck,
  ArrowRight,
  Copy,
  Check,
  MapPin,
  ShoppingBag,
  Download,
  Printer
} from 'lucide-react';
import { fetchOrderById, resolveImageUrl } from '../services/api';

export default function OrderSuccess() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!order);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!order && orderId) {
      fetchOrderById(orderId)
        .then(data => setOrder(data))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [orderId, order]);

  const handleCopyOrder = () => {
    const num = order?.orderNumber || orderId;
    if (!num) return;
    navigator.clipboard.writeText(num);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrintInvoice = () => {
    window.print();
  };

  return (
    <div className="bg-[#F7F7F7] min-h-screen py-8 sm:py-12 font-body">
      {/* Centered Main Content Container - max-width: 780px */}
      <div className="w-full max-w-[780px] mx-auto px-4 sm:px-6 space-y-6 sm:space-y-7">
        
        {/* =========================================================================
            1. ORDER CONFIRMATION CARD
            ========================================================================= */}
        <div className="bg-white rounded-2xl p-6 sm:p-9 border border-[#E5E5E5] shadow-2xs text-center space-y-3.5">
          
          {/* Subtle green success icon container */}
          <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] bg-emerald-50 border border-emerald-200/80 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-2xs">
            <CheckCircle2 className="w-9 h-9 sm:w-10 sm:h-10 text-emerald-600" />
          </div>

          {/* Compact Status Badge */}
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50/90 border border-emerald-200/70 px-3.5 py-1 rounded-full inline-block">
              Order Confirmed &amp; Processing
            </span>
          </div>

          {/* Heading */}
          <h1 className="font-headline font-bold text-2xl sm:text-[28px] text-[#222222] tracking-tight leading-tight">
            Thank You for Your Order!
          </h1>

          {/* Description */}
          <p className="font-normal text-[14px] text-neutral-500 max-w-xl mx-auto leading-relaxed">
            Your order has been successfully received. Our team is preparing your items for delivery.
          </p>

          {/* Order ID Box with Copy Action */}
          <div className="flex items-center justify-center pt-1">
            <div className="bg-white border border-[#e2e3e1] px-4 py-2 rounded-xl text-xs sm:text-[13px] font-medium text-neutral-800 inline-flex items-center gap-2 shadow-2xs">
              <span className="text-neutral-500 font-normal">Order ID:</span>
              <span className="font-mono font-semibold text-black tracking-wide">
                {order?.orderNumber || orderId}
              </span>
              <button
                onClick={handleCopyOrder}
                className="text-neutral-400 hover:text-black transition-colors cursor-pointer p-0.5"
                title="Copy Order ID"
                aria-label="Copy Order ID"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            2. ORDER SUMMARY CARD
            ========================================================================= */}
        {order ? (
          <div className="bg-white rounded-2xl p-5 sm:p-8 border border-[#E5E5E5] shadow-2xs space-y-6">
            
            {/* Header: Title on Left, Payment info on Right */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E5E5E5]">
              <h2 className="font-headline text-xl font-bold text-[#222222]">
                Order Summary
              </h2>
              <div className="flex items-center gap-2 text-[13px] text-neutral-500">
                <span>Payment:</span>
                <span className="font-medium text-neutral-800">
                  {order.paymentMethod || 'COD'}
                </span>
                <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                  order.paymentStatus === 'Paid' || order.paymentStatus === 'Completed'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {order.paymentStatus || 'Pending'}
                </span>
              </div>
            </div>

            {/* Product Rows */}
            <div className="divide-y divide-neutral-100">
              {order.orderItems?.map((item, idx) => (
                <div key={idx} className="py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-[76px] h-[76px] rounded-xl bg-[#fbfbfa] border border-neutral-200/90 p-1.5 flex-shrink-0 flex items-center justify-center overflow-hidden">
                      {item.image && !String(item.image).includes('placeholder') ? (
                        <img
                          src={resolveImageUrl(item.image)}
                          alt={item.name}
                          className="w-full h-full object-contain"
                          onError={e => {
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : (
                        <Package className="w-6 h-6 text-neutral-300" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-['Manrope'] text-[15px] font-[600] text-[#111111] truncate">
                        {item.name}
                      </p>
                      <p className="text-[13px] font-[400] text-neutral-500 mt-0.5">
                        Quantity: {item.quantity}
                        {item.size ? ` • Size: ${item.size}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-['Manrope'] text-[15px] font-[650] text-[#111111] whitespace-nowrap">
                    ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            {/* Price Summary Breakdown */}
            <div className="pt-3 border-t border-neutral-100 space-y-2 text-[13px]">
              <div className="flex justify-between items-center text-neutral-600">
                <span className="font-[400]">Subtotal:</span>
                <span className="font-[500] text-[14px] text-neutral-900">
                  ₹{(order.itemsPrice || 0).toLocaleString('en-IN')}
                </span>
              </div>

              {order.discountAmount > 0 && (
                <div className="flex justify-between items-center text-emerald-700">
                  <span className="font-[400]">Discount:</span>
                  <span className="font-[500] text-[14px]">
                    -₹{order.discountAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center text-neutral-600">
                <span className="font-[400]">Shipping Charges:</span>
                <span className="font-[500] text-[14px] text-neutral-900">
                  {order.shippingPrice === 0 ? (
                    <span className="text-emerald-700 font-semibold">FREE</span>
                  ) : (
                    `₹${order.shippingPrice}`
                  )}
                </span>
              </div>

              {order.taxPrice > 0 && (
                <div className="flex justify-between items-center text-neutral-600">
                  <span className="font-[400]">GST / Tax:</span>
                  <span className="font-[500] text-[14px] text-neutral-900">
                    ₹{order.taxPrice.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {/* Grand Total with gold accent and subtle top border */}
              <div className="flex justify-between items-center pt-3 border-t border-neutral-200">
                <span className="font-['Manrope'] text-[17px] font-[700] text-neutral-900">
                  Total Amount:
                </span>
                <span className="font-['Manrope'] text-[17px] sm:text-[18px] font-[700] text-[#b8862d]">
                  ₹{(order.totalPrice || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Shipping Destination Compact Information Panel */}
            {order.shippingAddress && (
              <div className="bg-white border border-[#e2e3e1] p-4 sm:p-5 rounded-[12px] space-y-1.5 text-[13px]">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-neutral-500" />
                  <span>SHIPPING ADDRESS</span>
                </div>
                <p className="font-medium text-[14px] text-neutral-900">
                  {order.shippingAddress.fullName || order.customerName}{' '}
                  <span className="text-neutral-500 font-normal">
                    ({order.shippingAddress.phone || order.phone})
                  </span>
                </p>
                <p className="font-normal text-neutral-600 leading-relaxed">
                  {order.shippingAddress.house ? `${order.shippingAddress.house}, ` : ''}
                  {order.shippingAddress.street}
                </p>
                <p className="font-normal text-neutral-600 leading-relaxed">
                  {order.shippingAddress.city}, {order.shippingAddress.state} -{' '}
                  {order.shippingAddress.pincode}
                </p>
                {order.shippingAddress.landmark && (
                  <p className="text-[12px] text-neutral-400">
                    Landmark: {order.shippingAddress.landmark}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : loading ? (
          <div className="bg-white rounded-[24px] p-8 border border-[#e2e3e1] text-center text-neutral-400 text-sm animate-pulse">
            Loading order details...
          </div>
        ) : null}

        {/* =========================================================================
            3. E-COMMERCE POST-PURCHASE ACTIONS
            ========================================================================= */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
          
          {/* Track Your Order */}
          <Link
            to={order?.orderNumber ? `/track-order?orderId=${order.orderNumber}` : '/track-order'}
            className="w-full sm:w-auto h-[46px] px-6 bg-[#328F1B] hover:bg-[#287515] text-white font-body font-semibold text-sm rounded-lg transition-all shadow-xs inline-flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
          >
            <Truck className="w-4 h-4 text-white" />
            <span>Track Your Order</span>
          </Link>

          {/* Continue Shopping */}
          <Link
            to="/products"
            className="w-full sm:w-auto h-[46px] px-6 bg-white hover:bg-[#F7F7F7] text-[#222222] border border-[#E5E5E5] font-body font-semibold text-sm rounded-lg transition-all inline-flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#222222]" />
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4 text-[#777777]" />
          </Link>
        </div>

      </div>
    </div>
  );
}
