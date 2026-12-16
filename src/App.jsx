import React, { useState } from 'react';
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

// Pages
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import TrackOrder from './pages/TrackOrder';
import AuthPage from './pages/AuthPage';
import Account from './pages/Account';
import WishlistPage from './pages/WishlistPage';
import Contact from './pages/Contact';
import About from './pages/About';
import FAQ from './pages/FAQ';
import PriceLists from './pages/PriceLists';
import PriceListDetail from './pages/PriceListDetail';
import ShopByCategory from './pages/ShopByCategory';
import AdminDashboard from './pages/AdminDashboard';
import {
  ShippingPolicy,
  ReturnPolicy,
  PrivacyPolicy,
  TermsConditions
} from './pages/PolicyPages';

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
              <Header
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
                onOpenAccountModal={() => setAccountModalOpen(true)}
              />
              <Navbar />

              <main className="flex-grow">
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
