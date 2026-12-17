import React, { useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/layout/Header';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import FloatingContactButtons from './components/common/FloatingContactButtons';
import MobileMenu from './components/layout/MobileMenu';
import CartDrawer from './components/cart/CartDrawer';
import CheckoutModal from './components/checkout/CheckoutModal';
import AccountModal from './components/account/AccountModal';
import ScrollToTop from './components/common/ScrollToTop';

// Core Pages (eager)
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';

// Secondary Pages (code-split for faster initial load)
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const Account = lazy(() => import('./pages/Account'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const Contact = lazy(() => import('./pages/Contact'));
const About = lazy(() => import('./pages/About'));
const FAQ = lazy(() => import('./pages/FAQ'));
const PriceLists = lazy(() => import('./pages/PriceLists'));
const PriceListDetail = lazy(() => import('./pages/PriceListDetail'));
const ShopByCategory = lazy(() => import('./pages/ShopByCategory'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ShippingPolicy = lazy(() => import('./pages/PolicyPages').then(m => ({ default: m.ShippingPolicy })));
const ReturnPolicy = lazy(() => import('./pages/PolicyPages').then(m => ({ default: m.ReturnPolicy })));
const PrivacyPolicy = lazy(() => import('./pages/PolicyPages').then(m => ({ default: m.PrivacyPolicy })));
const TermsConditions = lazy(() => import('./pages/PolicyPages').then(m => ({ default: m.TermsConditions })));

// Context Providers
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import LocationModal from './components/layout/LocationModal';

function ProtectedAdminRoute({ children }) {
  const { user, isAdmin, loading } = useAuth();
  if (loading) return null;
  if (!user || !isAdmin) {
    return <Navigate to="/login?redirect=/admin/dashboard" replace />;
  }
  return children;
}

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [checkoutSummary, setCheckoutSummary] = useState(null);

  const handleProceedCheckout = summary => {
    setCheckoutSummary(summary);
    setCheckoutModalOpen(true);
  };

  return (
    <AuthProvider>
      <LocationProvider>
        <CartProvider>
          <WishlistProvider>
          <Router>
            <ScrollToTop />
            <div className="flex flex-col min-h-screen bg-white font-body text-[#222222]">
              <div className="sticky top-0 z-40 bg-white w-full">
                <Header
                  onOpenMobileMenu={() => setMobileMenuOpen(true)}
                  onOpenAccountModal={() => setAccountModalOpen(true)}
                />
                <Navbar />
              </div>

              <main className="flex-grow">
                <Suspense fallback={<div className="site-container py-16 text-center text-sm text-[#6B7280]">Loading...</div>}>
                  <Routes>
                  {/* Customer Core Routes */}
                  <Route path="/" element={<Home />} />
                  <Route path="/products" element={<Products />} />
                  <Route path="/categories/:slug" element={<Products />} />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/products/:id" element={<ProductDetail />} />
                  <Route path="/search" element={<Products />} />

                  {/* Shopping & Checkout */}
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/order-success/:orderId" element={<OrderSuccess />} />
                  <Route path="/track-order" element={<TrackOrder />} />

                  {/* Customer Authentication & Profile */}
                  <Route path="/login" element={<AuthPage />} />
                  <Route path="/register" element={<AuthPage />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/account/*" element={<Account />} />
                  <Route path="/wishlist" element={<WishlistPage />} />

                  {/* Information & Support */}
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/faq" element={<FAQ />} />
                  <Route path="/pages/faq" element={<FAQ />} />
                  <Route path="/pages/price-lists" element={<PriceLists />} />
                  <Route path="/pages/price-list/:slug" element={<PriceListDetail />} />
                  <Route path="/pages/shop-by-category" element={<ShopByCategory />} />

                  {/* Policies & Support */}
                  <Route path="/shipping" element={<ShippingPolicy />} />
                  <Route path="/shipping-policy" element={<ShippingPolicy />} />
                  <Route path="/returns" element={<ReturnPolicy />} />
                  <Route path="/return-policy" element={<ReturnPolicy />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/terms" element={<TermsConditions />} />
                  <Route path="/terms-and-conditions" element={<TermsConditions />} />

                  {/* Admin Portal */}
                  <Route
                    path="/admin"
                    element={<Navigate to="/admin/dashboard" replace />}
                  />
                  <Route
                    path="/admin/dashboard"
                    element={
                      <ProtectedAdminRoute>
                        <AdminDashboard />
                      </ProtectedAdminRoute>
                    }
                  />

                  {/* 404 Fallback */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </main>

              <Footer />
              <FloatingContactButtons />

              <MobileMenu
                isOpen={mobileMenuOpen}
                onClose={() => setMobileMenuOpen(false)}
                onOpenAccountModal={() => setAccountModalOpen(true)}
              />

              <CartDrawer
                onProceedCheckout={handleProceedCheckout}
              />

              <CheckoutModal
                isOpen={checkoutModalOpen}
                onClose={() => setCheckoutModalOpen(false)}
                summary={checkoutSummary}
              />

              <AccountModal
                isOpen={accountModalOpen}
                onClose={() => setAccountModalOpen(false)}
              />
              <LocationModal />
            </div>
          </Router>
        </WishlistProvider>
      </CartProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
