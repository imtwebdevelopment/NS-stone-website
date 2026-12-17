import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/products/ProductCard';

export default function WishlistPage() {
  const { wishlist, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (wishlist.length === 0) {
    return (
      <div className="bg-[#F8FAFC] min-h-[70vh] py-16 flex items-center justify-center px-4">
        <div className="w-full max-w-md mx-auto text-center bg-white p-8 sm:p-10 rounded-2xl border border-[#E5E7EB] shadow-sm">
          <div className="w-16 h-16 bg-rose-50 border border-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Heart className="w-7 h-7 fill-rose-500" />
          </div>
          <h2 className="font-headline font-bold text-2xl text-[#111827]">Your Wishlist is Empty</h2>
          <p className="font-body text-xs sm:text-sm text-[#6B7280] mt-2 mb-6 leading-relaxed">
            Tap the heart icon on any product to save it for easy access later.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 bg-[#167333] hover:bg-[#125C29] text-white font-body font-semibold text-sm px-6 py-3 rounded-xl transition-colors shadow-xs"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12">
      <div className="site-container">
        <div className="mb-6 sm:mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-headline font-bold text-2xl sm:text-3xl text-[#111827] tracking-tight">
              My Wishlist ({wishlist.length} saved)
            </h1>
            <p className="font-body text-xs sm:text-sm text-[#6B7280] mt-1">
              Your favorite stone care chemicals, diamond abrasives and adhesives.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {wishlist.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </div>
  );
}
