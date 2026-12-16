import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Package,
  ShoppingBag,
  Users,
  DollarSign,
  Plus,
  Trash2,
  Edit,
  ArrowRight,
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/apiClient';
import ColorPickerModal from '../components/admin/ColorPickerModal';

export default function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [pricingEdits, setPricingEdits] = useState({});
  const [pricingFilter, setPricingFilter] = useState('missing');
  const [pricingSearch, setPricingSearch] = useState('');
  const [savingPricing, setSavingPricing] = useState(false);
  const [assigningBrand, setAssigningBrand] = useState(false);
  const [showQuickBrandAdd, setShowQuickBrandAdd] = useState(false);
  const [quickBrandName, setQuickBrandName] = useState('');
  const [brandToAssign, setBrandToAssign] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // New product form modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editMsg, setEditMsg] = useState('');
  const [colorPickerState, setColorPickerState] = useState({ open: false, variantIndex: null });
  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: '',
    sku: '',
    category: '',
    price: '',
    discountPrice: '',
    discountPercentage: '',
    mrp: '',
    stock: '',
    size: '',
    description: '',
    image: ''
  });
  const [formMsg, setFormMsg] = useState('');

  useEffect(() => {
    if (!isAdmin) {
      navigate('/login?redirect=/admin/dashboard');
      return;
    }

    Promise.all([
      api.get('/products', { params: { activeOnly: false, limit: 300 } }),
      api.get('/categories', { params: { all: true } }),
      api.get('/brands', { params: { activeOnly: false } }),
      api.get('/orders')
    ])
      .then(([productsResponse, categoriesResponse, brandsResponse, ordersResponse]) => {
        const prodsData = productsResponse.data;
        const categoryData = categoriesResponse.data;
        const brandData = brandsResponse.data;
        const ordersData = ordersResponse.data;
        setProducts(Array.isArray(prodsData?.products) ? prodsData.products : []);
        setCategories(Array.isArray(categoryData) ? categoryData : []);
        setBrands(Array.isArray(brandData) ? brandData : []);
        setNewProduct(current => ({ ...current, category: current.category || categoryData[0]?.slug || '' }));
        setOrders(Array.isArray(ordersData) ? ordersData : []);
      })
      .catch(error => setLoadError(error.message || 'Failed to load admin data'))
      .finally(() => setLoading(false));
  }, [isAdmin, navigate]);

  const handleAssignBrandToCategory = async (brandObj, categorySlug) => {
    if (!brandObj || !categorySlug) return;
    setAssigningBrand(true);
    try {
      const nextCategories = Array.from(new Set([...(brandObj.categories || []), categorySlug]));
      const { data } = await api.put(`/brands/${brandObj._id}`, {
        categories: nextCategories
      });
      setBrands(prev => prev.map(b => (b._id === data._id ? data : b)));
      setNewProduct(prev => ({ ...prev, brand: data.slug }));
      setBrandToAssign('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign brand to category');
    } finally {
      setAssigningBrand(false);
    }
  };

  const handleCreateBrandForCategory = async (e) => {
    e.preventDefault();
    const trimmed = quickBrandName.trim();
    if (!trimmed || !newProduct.category) return;
    setAssigningBrand(true);
    try {
      const { data } = await api.post('/brands', {
        name: trimmed,
        categories: [newProduct.category],
        isActive: true
      });
      setBrands(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewProduct(prev => ({ ...prev, brand: data.slug }));
      setQuickBrandName('');
      setShowQuickBrandAdd(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create brand');
    } finally {
      setAssigningBrand(false);
    }
  };

  const handleCreateProduct = async e => {
    e.preventDefault();
    setFormMsg('');

    try {
      if (!newProduct.price || !Number.isFinite(Number(newProduct.price)) || Number(newProduct.price) <= 0) {
        setFormMsg('Product Price is required and must be a positive number');
        return;
      }
      if (newProduct.discountPrice !== '' && newProduct.discountPrice !== null && newProduct.discountPrice !== undefined) {
        if (!Number.isFinite(Number(newProduct.discountPrice)) || Number(newProduct.discountPrice) < 0) {
          setFormMsg('Discount Price must be a valid non-negative number');
          return;
        }
        if (Number(newProduct.discountPrice) > Number(newProduct.price)) {
          setFormMsg('Discount Price cannot be greater than Product Price');
          return;
        }
      }

      const calculatedDiscount = (newProduct.price && Number(newProduct.discountPrice) > 0 && Number(newProduct.price) > 0 && Number(newProduct.discountPrice) < Number(newProduct.price))
        ? Math.round(((Number(newProduct.price) - Number(newProduct.discountPrice)) / Number(newProduct.price)) * 100)
        : null;

      const { data } = await api.post('/products', {
        ...newProduct,
        image: '',
        originalPrice: Number(newProduct.price),
        price: Number(newProduct.price),
        discountPrice: newProduct.discountPrice === '' ||
          newProduct.discountPrice === null ||
          newProduct.discountPrice === undefined ||
          Number(newProduct.discountPrice) <= 0 ||
          Number(newProduct.discountPrice) === Number(newProduct.price)
          ? null
          : Number(newProduct.discountPrice),
        discountPercentage: calculatedDiscount,
        mrp: newProduct.mrp === '' ? (newProduct.discountPrice ? Number(newProduct.price) : null) : Number(newProduct.mrp),
        stock: newProduct.stock === '' ? null : Number(newProduct.stock)
      });

      setProducts(prev => [data, ...prev]);
      setShowAddModal(false);
      setShowQuickBrandAdd(false);
      setQuickBrandName('');
      setBrandToAssign('');
      setNewProduct({
        name: '',
        brand: '',
        sku: '',
        category: categories[0]?.slug || '',
        price: '',
        discountPrice: '',
        discountPercentage: '',
        mrp: '',
        stock: '',
        size: '',
        description: '',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCSXCIJPEceZGNuZyqKbhC8_BQArcQi3WMXEc0P1DzHrfhrQ3TAanwLtSHf3WCpP5t5jzjixohSK2FmRJXb0xDrW1BJr5WPP7Rce_dYV-5Q8wfaBDnS8Gq0HO83ki9DIQB9bzdanqfEYyU4zAgyMTbGdGs-wJu61xNxNbQPEvIN0wqzXv2_eVGH1lslY0QvOmjIkfsX0weN7Qp_4kELbQkg0tyCMS_Xi-Wx8DneX7w'
      });
    } catch (err) {
      setFormMsg(err.response?.data?.message || err.message || 'Failed to create product');
    }
  };

  const handleOpenEditProduct = product => {
    setEditMsg('');
    setEditingProduct({
      ...product,
      attributes: Array.isArray(product.attributes)
        ? product.attributes.map(a => ({
          ...a,
          options: Array.isArray(a.options) ? a.options.map(o => ({ ...o })) : []
        }))
        : [],
      variants: Array.isArray(product.variants)
        ? product.variants.map(v => ({ ...v }))
        : []
    });
  };

  const handleGenerateCombinations = () => {
    if (!editingProduct) return;
    const validAttrs = (editingProduct.attributes || []).filter(
      a => a.name && a.name.trim() && Array.isArray(a.options) && a.options.some(o => o.label && o.label.trim())
    );
    if (validAttrs.length === 0) return;

    const optionArrays = validAttrs.map(a =>
      a.options
        .filter(o => o.label && o.label.trim())
        .map(o => ({ attrName: a.name.trim(), label: o.label.trim(), colorHex: o.colorHex || '' }))
    );

    const cartesian = optionArrays.reduce(
      (acc, curr) => acc.flatMap(prev => curr.map(item => [...prev, item])),
      [[]]
    );

    const existingVariants = editingProduct.variants || [];
    const generated = cartesian.map((combo, idx) => {
      const comboName = combo.map(c => c.label).join(' / ');
      const existing = existingVariants.find(v => {
        if (Array.isArray(v.attributes) && v.attributes.length === combo.length) {
          return combo.every(c =>
            v.attributes.some(va => va.name.toLowerCase() === c.attrName.toLowerCase() && va.value.toLowerCase() === c.label.toLowerCase())
          );
        }
        return v.name === comboName;
      });

      const colorItem = combo.find(c => /colou?r/i.test(c.attrName));
      const sizeItem = combo.find(c => /size|length|weight|pack/i.test(c.attrName));

      return {
        ...(existing || {}),
        name: comboName,
        attributes: combo.map(c => ({ name: c.attrName, value: c.label })),
        colorName: colorItem ? colorItem.label : (existing?.colorName || ''),
        colorHex: colorItem ? colorItem.colorHex : (existing?.colorHex || ''),
        color: colorItem ? colorItem.colorHex : (existing?.color || ''),
        size: sizeItem ? sizeItem.label : (existing?.size || ''),
        price: existing?.price ?? Number(editingProduct.price || 0),
        stock: existing?.stock ?? 0,
        sku: existing?.sku || `${editingProduct.sku || 'VAR'}-${idx + 1}`,
        isActive: existing?.isActive !== false
      };
    });

    setEditingProduct(prev => ({ ...prev, variants: generated }));
  };

  const handleSaveEditProduct = async e => {
    e.preventDefault();
    if (!editingProduct) return;
    setEditSaving(true);
    setEditMsg('');
    try {
      const targetId = editingProduct._id || editingProduct.id;
      const { data } = await api.put(`/products/${encodeURIComponent(targetId)}`, {
        name: editingProduct.name,
        price: Number(editingProduct.price),
        discountPrice: editingProduct.discountPrice ? Number(editingProduct.discountPrice) : null,
        stock: editingProduct.stock === '' || editingProduct.stock == null ? null : Number(editingProduct.stock),
        description: editingProduct.description,
        attributes: editingProduct.attributes || [],
        variants: editingProduct.variants
      });
      setProducts(prev => prev.map(p => ((p._id || p.id) === targetId ? data : p)));
      setEditingProduct(null);
    } catch (err) {
      setEditMsg(err.message || 'Failed to update product');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteProduct = async id => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await api.delete(`/products/${encodeURIComponent(id)}`);
      setProducts(prev => prev.filter(p => (p._id || p.id) !== id));
    } catch (error) {
      setLoadError(error.message || 'Failed to delete product');
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const { data } = await api.put(`/orders/${encodeURIComponent(orderId)}/status`, {
        orderStatus: newStatus
      });
      setOrders(prev => prev.map(o => (o._id === orderId || o.orderNumber === orderId ? data : o)));
    } catch (error) {
      setLoadError(error.message || 'Failed to update order status');
    }
  };

  if (!isAdmin) return null;

  const totalRevenue = orders.reduce((acc, o) => acc + (o.totalPrice || 0), 0);

  return (
    <div className="bg-[#f9f9f7] min-h-screen py-8 sm:py-12">
      <div className="site-container">

        {/* Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 mb-8 border-b border-neutral-200 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-amber-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded tracking-wider uppercase">
                Admin Console
              </span>
              <span className="text-xs text-neutral-500 font-mono">v1.0</span>
            </div>
            <h1 className="font-['Manrope'] font-bold text-2xl sm:text-3xl text-black mt-1">
              Store Management Portal
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-black text-[#ffdf9c] font-semibold text-xs px-4 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          </div>
        </div>

        {loadError && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{loadError}</p>}

        {/* Top Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-[#e2e3e1] shadow-2xs">
            <span className="text-xs text-neutral-500 font-medium">Total Products</span>
            <p className="font-['Manrope'] font-bold text-2xl text-black mt-1">{products.length}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-[#e2e3e1] shadow-2xs">
            <span className="text-xs text-neutral-500 font-medium">Orders Placed</span>
            <p className="font-['Manrope'] font-bold text-2xl text-black mt-1">{orders.length}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-[#e2e3e1] shadow-2xs">
            <span className="text-xs text-neutral-500 font-medium">Total Revenue</span>
            <p className="font-['Manrope'] font-bold text-2xl text-black mt-1">₹{totalRevenue.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-[#e2e3e1] shadow-2xs">
            <span className="text-xs text-neutral-500 font-medium">Active Warehouse</span>
            <p className="font-['Manrope'] font-bold text-base text-emerald-700 mt-2">Bangalore Depot</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 border-b border-neutral-200 mb-6">
          <button
            onClick={() => setActiveTab('products')}
            className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 cursor-pointer transition-colors ${activeTab === 'products' ? 'border-black text-black' : 'border-transparent text-neutral-500 hover:text-black'
              }`}
          >
            Products ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 cursor-pointer transition-colors ${activeTab === 'orders' ? 'border-black text-black' : 'border-transparent text-neutral-500 hover:text-black'
              }`}
          >
            Customer Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('pricing')}
            className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 cursor-pointer transition-colors ${activeTab === 'pricing' ? 'border-black text-black' : 'border-transparent text-neutral-500 hover:text-black'
              }`}
          >
            Manage Prices & Stock
          </button>
        </div>

        {/* Tab 3: Manage Prices & Stock */}
        {activeTab === 'pricing' && (() => {
          const getProductStatus = p => {
            const regPrice = p.originalPrice ?? p.price;
            const priceMissing = regPrice === null || regPrice === undefined || Number(regPrice) <= 0;
            const stockMissing = p.stock === null || p.stock === undefined || p.stock === '';
            if (priceMissing && stockMissing) return 'Price & Stock Missing';
            if (priceMissing) return 'Price Missing';
            if (stockMissing) return 'Stock Missing';
            return 'Completed';
          };

          const counts = products.reduce(
            (acc, p) => {
              const st = getProductStatus(p);
              acc.total += 1;
              if (st === 'Price & Stock Missing') acc.both += 1;
              else if (st === 'Price Missing') acc.price += 1;
              else if (st === 'Stock Missing') acc.stock += 1;
              else acc.completed += 1;
              return acc;
            },
            { total: 0, price: 0, stock: 0, both: 0, completed: 0 }
          );

          const filtered = products.filter(p => {
            const st = getProductStatus(p);
            if (pricingFilter === 'missing' && st === 'Completed') return false;
            if (pricingFilter === 'price-missing' && st !== 'Price Missing' && st !== 'Price & Stock Missing') return false;
            if (pricingFilter === 'stock-missing' && st !== 'Stock Missing' && st !== 'Price & Stock Missing') return false;
            if (pricingFilter === 'completed' && st !== 'Completed') return false;
            if (pricingSearch.trim()) {
              const q = pricingSearch.trim().toLowerCase();
              return (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q);
            }
            return true;
          });

          const saveBulkEdits = async (idsToSave = null) => {
            const entries = Object.entries(pricingEdits).filter(([id]) => !idsToSave || idsToSave.includes(id));
            if (entries.length === 0) return;
            setSavingPricing(true);
            try {
              const updates = entries.map(([id, vals]) => {
                const payload = { id };
                if (vals.price !== undefined && vals.price !== '') {
                  payload.originalPrice = Number(vals.price);
                  payload.price = Number(vals.price);
                }
                if (vals.discountPrice !== undefined) {
                  payload.discountPrice = vals.discountPrice === '' ? null : Number(vals.discountPrice);
                }
                if (vals.stock !== undefined && vals.stock !== '') {
                  payload.stock = Number(vals.stock);
                }
                return payload;
              });
              await api.patch('/products/bulk-pricing-stock', { updates });
              const { data: refreshed } = await api.get('/products', { params: { limit: 500, activeOnly: false } });
              setProducts(Array.isArray(refreshed?.products) ? refreshed.products : []);
              setPricingEdits(prev => {
                const next = { ...prev };
                entries.forEach(([id]) => delete next[id]);
                return next;
              });
            } catch (err) {
              alert(err.response?.data?.message || 'Failed to save pricing/stock updates');
            } finally {
              setSavingPricing(false);
            }
          };

          return (
            <div className="space-y-4">
              {/* Summary Report */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="bg-white p-3 rounded-xl border border-neutral-200">
                  <div className="text-neutral-500">Total Products</div>
                  <div className="text-lg font-bold text-black">{counts.total}</div>
                </div>
                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
                  <div className="text-amber-800">Price Missing</div>
                  <div className="text-lg font-bold text-amber-900">{counts.price}</div>
                </div>
                <div className="bg-orange-50 p-3 rounded-xl border border-orange-200">
                  <div className="text-orange-800">Stock Missing</div>
                  <div className="text-lg font-bold text-orange-900">{counts.stock}</div>
                </div>
                <div className="bg-rose-50 p-3 rounded-xl border border-rose-200">
                  <div className="text-rose-800">Price & Stock Missing</div>
                  <div className="text-lg font-bold text-rose-900">{counts.both}</div>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                  <div className="text-emerald-800">Completed</div>
                  <div className="text-lg font-bold text-emerald-900">{counts.completed}</div>
                </div>
              </div>

              {/* Filter & Save All */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-neutral-200 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={pricingSearch}
                    onChange={e => setPricingSearch(e.target.value)}
                    placeholder="Search product or SKU..."
                    className="bg-[#f9f9f7] px-3 py-1.5 rounded-lg border border-neutral-300 w-56"
                  />
                  <select
                    value={pricingFilter}
                    onChange={e => setPricingFilter(e.target.value)}
                    className="bg-[#f9f9f7] px-3 py-1.5 rounded-lg border border-neutral-300 font-semibold"
                  >
                    <option value="missing">Missing Price or Stock</option>
                    <option value="price-missing">Price Missing</option>
                    <option value="stock-missing">Stock Missing</option>
                    <option value="completed">Completed</option>
                    <option value="all">All Products</option>
                  </select>
                </div>
                {Object.keys(pricingEdits).length > 0 && (
                  <button
                    type="button"
                    disabled={savingPricing}
                    onClick={() => saveBulkEdits()}
                    className="px-4 py-2 rounded-lg bg-[#2F941B] hover:bg-[#267a15] text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingPricing ? 'Saving...' : `Save All Changed (${Object.keys(pricingEdits).length})`}
                  </button>
                )}
              </div>

              {/* Editable Table */}
              <div className="bg-white rounded-2xl border border-[#e2e3e1] shadow-2xs overflow-x-auto">
                <table className="w-full text-left text-xs font-['Inter']">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3.5">Product</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Regular Price (₹)</th>
                      <th className="p-3.5">Discount Price (₹)</th>
                      <th className="p-3.5">Discount %</th>
                      <th className="p-3.5">Stock Qty</th>
                      <th className="p-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filtered.map(p => {
                      const id = String(p._id || p.id);
                      const status = getProductStatus(p);
                      const edit = pricingEdits[id] || {};
                      const regVal = edit.price !== undefined ? edit.price : (p.originalPrice ?? p.price ?? '');
                      const discVal = edit.discountPrice !== undefined ? edit.discountPrice : (p.discountPrice ?? '');
                      const stockVal = edit.stock !== undefined ? edit.stock : (p.stock ?? '');
                      const discPct = regVal && discVal && Number(regVal) > Number(discVal)
                        ? Math.round(((Number(regVal) - Number(discVal)) / Number(regVal)) * 100)
                        : 0;
                      const isDirty = Boolean(pricingEdits[id]);

                      return (
                        <tr key={id} className="hover:bg-neutral-50/70">
                          <td className="p-3.5 font-medium text-[#171717] max-w-[240px] truncate">{p.name}</td>
                          <td className="p-3.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
                              status === 'Completed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : status === 'Price & Stock Missing'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-800'
                            }`}>
                              {status}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={regVal}
                              onChange={e => setPricingEdits(prev => ({ ...prev, [id]: { ...prev[id], price: e.target.value } }))}
                              className="w-24 bg-[#f9f9f7] px-2 py-1 rounded border border-neutral-300"
                            />
                          </td>
                          <td className="p-3.5">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={discVal}
                              onChange={e => setPricingEdits(prev => ({ ...prev, [id]: { ...prev[id], discountPrice: e.target.value } }))}
                              className="w-24 bg-[#f9f9f7] px-2 py-1 rounded border border-neutral-300"
                            />
                          </td>
                          <td className="p-3.5 text-[#16803C] font-semibold">
                            {discPct > 0 ? `${discPct}%` : '—'}
                          </td>
                          <td className="p-3.5">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={stockVal}
                              onChange={e => setPricingEdits(prev => ({ ...prev, [id]: { ...prev[id], stock: e.target.value } }))}
                              className="w-20 bg-[#f9f9f7] px-2 py-1 rounded border border-neutral-300"
                            />
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              disabled={!isDirty || savingPricing}
                              onClick={() => saveBulkEdits([id])}
                              className="px-3 py-1 rounded bg-[#2F941B] text-white font-semibold disabled:opacity-40 cursor-pointer"
                            >
                              Save
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* Tab 1: Products Table */}
        {activeTab === 'products' && (
          <div className="bg-white rounded-2xl border border-[#e2e3e1] shadow-2xs overflow-x-auto">
            <table className="w-full text-left text-xs font-['Inter']">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">SKU</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {products.map(p => (
                  <tr key={p._id || p.id || p.slug || p.sku} className="hover:bg-neutral-50/80 transition-colors">
                    <td className="p-4 flex items-center gap-3">
                      {p.image ? (
                        <img src={p.image} alt="" className="w-10 h-10 object-contain rounded border border-neutral-200 p-1 bg-white" />
                      ) : (
                        <div className="w-10 h-10 flex items-center justify-center rounded border border-neutral-200 bg-neutral-50 text-neutral-400">
                          <Package className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <span className="font-semibold text-black line-clamp-1 max-w-xs">{p.name}</span>
                        <span className="text-[10px] text-neutral-500 uppercase font-bold">{p.brandName || p.brand || 'No brand'}</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono font-semibold text-neutral-700">{p.sku || '—'}</td>
                    <td className="p-4 text-neutral-600 line-clamp-1 max-w-[160px]">{p.categoryName || p.category || '—'}</td>
                    <td className="p-4 font-bold text-black">
                      {p.discountPrice != null &&
                        Number(p.discountPrice) > 0 &&
                        Number(p.discountPrice) < Number(p.originalPrice ?? p.price) ? (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>₹{Number(p.discountPrice).toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-neutral-400 line-through">
                            ₹{Number(p.originalPrice ?? p.price).toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] text-emerald-700">
                            {Math.round(((Number(p.originalPrice ?? p.price) - Number(p.discountPrice)) / Number(p.originalPrice ?? p.price)) * 100)}% OFF
                          </span>
                        </div>
                      ) : (
                        (p.originalPrice ?? p.price) == null
                          ? '—'
                          : `₹${Number(p.originalPrice ?? p.price).toLocaleString('en-IN')}`
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.isActive === false ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}`}>
                        {p.isActive === false ? 'Inactive' : 'Active'} · {p.stock == null ? 'Stock unknown' : `${p.stock} in stock`}
                      </span>
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenEditProduct(p)}
                        className="text-[#2F941B] hover:text-[#167333] p-1 mr-2 cursor-pointer"
                        title="Edit product"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p._id || p.id || p.sku)}
                        className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Orders Table */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl border border-[#e2e3e1] shadow-2xs overflow-x-auto">
            {orders.length === 0 ? (
              <p className="p-10 text-center text-xs text-neutral-500">No orders received yet.</p>
            ) : (
              <table className="w-full text-left text-xs font-['Inter']">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-4">Order ID</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Items</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {loading ? (
                    <tr><td className="p-8 text-center text-neutral-500" colSpan="6">Loading products...</td></tr>
                  ) : products.length === 0 ? (
                    <tr><td className="p-8 text-center text-neutral-500" colSpan="6">No products found.</td></tr>
                  ) : null}
                  {orders.map(o => (
                    <tr key={o._id || o.orderNumber} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="p-4 font-mono font-bold text-black">{o.orderNumber}</td>
                      <td className="p-4">
                        <span className="font-semibold text-black block">{o.customerName}</span>
                        <span className="text-[10px] text-neutral-500">{o.phone}</span>
                      </td>
                      <td className="p-4 text-neutral-600">{o.orderItems?.length || 1} item(s)</td>
                      <td className="p-4 font-bold text-black">₹{o.totalPrice?.toLocaleString('en-IN')}</td>
                      <td className="p-4">
                        <select
                          value={o.orderStatus || 'Order Placed'}
                          onChange={e => handleUpdateOrderStatus(o._id || o.orderNumber, e.target.value)}
                          className="bg-neutral-100 border border-neutral-300 rounded px-2 py-1 text-xs font-medium cursor-pointer"
                        >
                          <option value="Order Placed">Order Placed</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Out for Delivery">Out for Delivery</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="p-4 text-right">
                        <Link
                          to={`/order-success/${o.orderNumber || o._id}`}
                          className="text-amber-700 hover:underline font-semibold"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Add Product Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-['Manrope'] font-bold text-lg text-black">Add New Product</h3>
                <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-black">✕</button>
              </div>

              {formMsg && <p className="text-xs text-rose-600">{formMsg}</p>}

              <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={newProduct.name}
                    onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                    placeholder="Product name"
                    className="w-full bg-[#f9f9f7] p-2.5 rounded-lg border border-neutral-300"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Brand</label>
                    <select
                      value={newProduct.brand}
                      onChange={e => setNewProduct({ ...newProduct, brand: e.target.value })}
                      className="w-full bg-[#f9f9f7] p-2.5 rounded-lg border border-neutral-300"
                    >
                      <option value="">No identifiable brand</option>
                      {brands
                        .filter(brand => !newProduct.category || (brand.categories || []).includes(newProduct.category))
                        .map(brand => <option key={brand._id} value={brand.slug}>{brand.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">SKU *</label>
                    <input
                      type="text"
                      value={newProduct.sku}
                      onChange={e => setNewProduct({ ...newProduct, sku: e.target.value.toUpperCase() })}
                      placeholder="Optional"
                      className="w-full bg-[#f9f9f7] p-2.5 rounded-lg border border-neutral-300 uppercase font-mono"
                    />
                  </div>
                </div>

                {/* Brand-Category Assignment Helper */}
                {newProduct.category && (() => {
                  const selectedBrandObj = brands.find(b => b.slug === newProduct.brand);
                  const isSelectedBrandAssigned = !selectedBrandObj || (selectedBrandObj.categories || []).includes(newProduct.category);
                  const unassignedBrands = brands.filter(b => !(b.categories || []).includes(newProduct.category));

                  return (
                    <div className="space-y-2">
                      {!isSelectedBrandAssigned && selectedBrandObj && (
                        <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                          <span>
                            <strong>{selectedBrandObj.name}</strong> is not assigned to this category yet.
                          </span>
                          <button
                            type="button"
                            disabled={assigningBrand}
                            onClick={() => handleAssignBrandToCategory(selectedBrandObj, newProduct.category)}
                            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer disabled:opacity-50 flex-shrink-0"
                          >
                            {assigningBrand ? 'Assigning...' : 'Assign to Category'}
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-600">
                        {unassignedBrands.length > 0 && (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={brandToAssign}
                              onChange={e => setBrandToAssign(e.target.value)}
                              className="bg-[#f9f9f7] px-2 py-1 rounded border border-neutral-300 text-[11px]"
                            >
                              <option value="">Assign existing brand...</option>
                              {unassignedBrands.map(b => (
                                <option key={b._id} value={b._id}>{b.name}</option>
                              ))}
                            </select>
                            {brandToAssign && (
                              <button
                                type="button"
                                disabled={assigningBrand}
                                onClick={() => {
                                  const b = unassignedBrands.find(item => item._id === brandToAssign);
                                  if (b) handleAssignBrandToCategory(b, newProduct.category);
                                }}
                                className="px-2 py-1 rounded bg-[#2F941B] text-white font-semibold cursor-pointer disabled:opacity-50"
                              >
                                {assigningBrand ? '...' : 'Assign'}
                              </button>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => setShowQuickBrandAdd(prev => !prev)}
                          className="text-[#2F941B] hover:underline font-semibold cursor-pointer"
                        >
                          {showQuickBrandAdd ? 'Cancel new brand' : '+ Create new brand'}
                        </button>
                      </div>

                      {showQuickBrandAdd && (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={quickBrandName}
                            onChange={e => setQuickBrandName(e.target.value)}
                            placeholder="New brand name"
                            className="flex-1 bg-[#f9f9f7] px-2.5 py-1.5 rounded-lg border border-neutral-300 text-xs"
                          />
                          <button
                            type="button"
                            disabled={assigningBrand || !quickBrandName.trim()}
                            onClick={handleCreateBrandForCategory}
                            className="px-3 py-1.5 rounded-lg bg-[#2F941B] text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
                          >
                            {assigningBrand ? 'Saving...' : 'Create & Assign'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div>
                  <label className="block font-semibold mb-1">Category *</label>
                  <select
                    required
                    value={newProduct.category}
                    onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
                    className="w-full bg-[#f9f9f7] p-2.5 rounded-lg border border-neutral-300"
                  >
                    <option value="">Select a category</option>
                    {categories.map(category => <option key={category._id} value={category.slug}>{category.name}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Product Price (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={newProduct.price}
                      onChange={e => {
                        const val = e.target.value;
                        const disc = newProduct.discountPrice;
                        let pct = '';
                        if (val && disc && Number(val) > 0 && Number(disc) < Number(val)) {
                          pct = Math.round(((Number(val) - Number(disc)) / Number(val)) * 100);
                        }
                        setNewProduct({ ...newProduct, price: val, discountPercentage: pct });
                      }}
                      placeholder="2500"
                      className="w-full bg-[#f9f9f7] p-2.5 rounded-lg border border-neutral-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Discount Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={newProduct.discountPrice}
                      onChange={e => {
                        const val = e.target.value;
                        const reg = newProduct.price;
                        let pct = '';
                        if (reg && val && Number(reg) > 0 && Number(val) < Number(reg)) {
                          pct = Math.round(((Number(reg) - Number(val)) / Number(reg)) * 100);
                        }
                        setNewProduct({ ...newProduct, discountPrice: val, discountPercentage: pct });
                      }}
                      placeholder="2000"
                      className="w-full bg-[#f9f9f7] p-2.5 rounded-lg border border-neutral-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Discount %</label>
                    <input
                      type="text"
                      readOnly
                      value={newProduct.discountPercentage ? `${newProduct.discountPercentage}%` : ''}
                      placeholder="Auto-calculated"
                      className="w-full bg-neutral-100 p-2.5 rounded-lg border border-neutral-300 text-neutral-500 cursor-not-allowed select-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Stock Quantity</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={newProduct.stock}
                      onChange={e => setNewProduct({ ...newProduct, stock: e.target.value })}
                      placeholder="Optional"
                      className="w-full bg-[#f9f9f7] p-2.5 rounded-lg border border-neutral-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={newProduct.description}
                    onChange={e => setNewProduct({ ...newProduct, description: e.target.value })}
                    className="w-full bg-[#f9f9f7] p-2.5 rounded-lg border border-neutral-300"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 border rounded-lg hover:bg-neutral-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-black text-[#ffdf9c] font-bold rounded-lg hover:bg-neutral-800"
                  >
                    Create Product
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Product & Variants Modal */}
        {editingProduct && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden my-auto max-h-[90vh] flex flex-col">
              <div className="p-4 sm:p-5 border-b border-neutral-200 flex items-center justify-between bg-[#F7F7F7]">
                <h3 className="font-headline font-bold text-lg text-[#222222]">
                  Edit Product: {editingProduct.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="text-neutral-400 hover:text-black cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditProduct} className="p-5 overflow-y-auto space-y-4 text-xs">
                {editMsg && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">
                    {editMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Product Name</label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name || ''}
                      onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      className="hr-input"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Base Price (₹)</label>
                    <input
                      type="number"
                      required
                      value={editingProduct.price ?? ''}
                      onChange={e => setEditingProduct({ ...editingProduct, price: e.target.value })}
                      className="hr-input"
                    />
                  </div>
                </div>

                {/* Product Attributes Builder */}
                <div className="pt-3 border-t border-neutral-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-headline font-bold text-sm text-[#222222]">
                      Product Attributes ({(editingProduct.attributes || []).length})
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct(prev => ({
                            ...prev,
                            attributes: [
                              ...(prev.attributes || []),
                              { name: '', displayOrder: (prev.attributes || []).length, isFilterable: true, options: [{ label: '', colorHex: '' }] }
                            ]
                          }))
                        }
                        className="btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Product Attribute</span>
                      </button>
                      {(editingProduct.attributes || []).length > 0 && (
                        <button
                          type="button"
                          onClick={handleGenerateCombinations}
                          className="btn-primary px-3 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          Generate Variant Combinations
                        </button>
                      )}
                    </div>
                  </div>

                  {(editingProduct.attributes || []).map((attr, aIdx) => {
                    const isColorAttr = /colou?r/i.test(attr.name || '');
                    return (
                      <div key={aIdx} className="p-3 rounded-xl border border-[#E5E5E5] bg-white space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Attribute Name (e.g. Colour, Size, Thickness)"
                            value={attr.name || ''}
                            onChange={e => {
                              const next = [...(editingProduct.attributes || [])];
                              next[aIdx] = { ...next[aIdx], name: e.target.value };
                              setEditingProduct({ ...editingProduct, attributes: next });
                            }}
                            className="hr-input text-xs flex-1"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct(prev => ({
                                ...prev,
                                attributes: (prev.attributes || []).filter((_, i) => i !== aIdx)
                              }))
                            }
                            className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                            title="Remove attribute"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <label className="inline-flex items-center gap-2 text-[11px] text-neutral-700 font-medium cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={attr.isFilterable !== false}
                            onChange={e => {
                              const next = [...(editingProduct.attributes || [])];
                              next[aIdx] = { ...next[aIdx], isFilterable: e.target.checked };
                              setEditingProduct({ ...editingProduct, attributes: next });
                            }}
                            className="rounded border-neutral-300 text-[#2F941B] focus:ring-[#2F941B]"
                          />
                          <span>Show this variant as a category filter</span>
                        </label>

                        <div className="flex flex-wrap items-center gap-2">
                          {(attr.options || []).map((opt, oIdx) => (
                            <div key={oIdx} className="inline-flex items-center gap-1.5 bg-[#F7F7F7] border border-[#E5E5E5] rounded-lg px-2 py-1">
                              {isColorAttr && (
                                <input
                                  type="color"
                                  value={opt.colorHex || '#000000'}
                                  onChange={e => {
                                    const next = [...(editingProduct.attributes || [])];
                                    const opts = [...(next[aIdx].options || [])];
                                    opts[oIdx] = { ...opts[oIdx], colorHex: e.target.value };
                                    next[aIdx] = { ...next[aIdx], options: opts };
                                    setEditingProduct({ ...editingProduct, attributes: next });
                                  }}
                                  className="w-5 h-5 rounded cursor-pointer border-0 p-0"
                                />
                              )}
                              <input
                                type="text"
                                placeholder="Option"
                                value={opt.label || ''}
                                onChange={e => {
                                  const next = [...(editingProduct.attributes || [])];
                                  const opts = [...(next[aIdx].options || [])];
                                  opts[oIdx] = { ...opts[oIdx], label: e.target.value };
                                  next[aIdx] = { ...next[aIdx], options: opts };
                                  setEditingProduct({ ...editingProduct, attributes: next });
                                }}
                                className="bg-transparent text-xs w-24 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...(editingProduct.attributes || [])];
                                  next[aIdx] = {
                                    ...next[aIdx],
                                    options: (next[aIdx].options || []).filter((_, i) => i !== oIdx)
                                  };
                                  setEditingProduct({ ...editingProduct, attributes: next });
                                }}
                                className="text-neutral-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...(editingProduct.attributes || [])];
                              next[aIdx] = {
                                ...next[aIdx],
                                options: [...(next[aIdx].options || []), { label: '', colorHex: isColorAttr ? '#000000' : '' }]
                              };
                              setEditingProduct({ ...editingProduct, attributes: next });
                            }}
                            className="text-xs font-semibold text-[#2F941B] hover:underline cursor-pointer px-1"
                          >
                            + Add Option
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Generated Variations Combination Table */}
                {editingProduct.variants.length > 0 && (
                  <div className="pt-3 border-t border-neutral-200 space-y-2">
                    <h4 className="font-headline font-bold text-sm text-[#222222]">
                      Generated Variations ({editingProduct.variants.length})
                    </h4>
                    <div className="overflow-x-auto border border-[#E5E5E5] rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F7F7] border-b border-[#E5E5E5] text-[#222222]">
                            <th className="py-2 px-3 font-bold">Combination</th>
                            <th className="py-2 px-3 font-bold">Price (₹)</th>
                            <th className="py-2 px-3 font-bold">Stock</th>
                            <th className="py-2 px-3 font-bold">SKU</th>
                            <th className="py-2 px-3 font-bold text-center">Active</th>
                            <th className="py-2 px-3 font-bold text-right">Remove</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E5E5]">
                          {editingProduct.variants.map((variant, idx) => (
                            <tr key={idx} className="hover:bg-[#F7F7F7]/60">
                              <td className="py-2 px-3 font-semibold text-[#222222] whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  {(variant.colorHex || variant.color) && (
                                    <span
                                      className="w-3.5 h-3.5 rounded-full border border-neutral-300 flex-shrink-0"
                                      style={{ backgroundColor: variant.colorHex || variant.color }}
                                    />
                                  )}
                                  <span>{variant.name || `Variation #${idx + 1}`}</span>
                                </div>
                              </td>
                              <td className="py-2 px-3">
                                <input
                                  type="number"
                                  value={variant.price ?? ''}
                                  onChange={e => {
                                    const updated = [...editingProduct.variants];
                                    updated[idx] = { ...updated[idx], price: Number(e.target.value) };
                                    setEditingProduct({ ...editingProduct, variants: updated });
                                  }}
                                  className="hr-input text-xs w-24 py-1"
                                />
                              </td>
                              <td className="py-2 px-3">
                                <input
                                  type="number"
                                  value={variant.stock ?? ''}
                                  onChange={e => {
                                    const updated = [...editingProduct.variants];
                                    updated[idx] = { ...updated[idx], stock: Number(e.target.value) };
                                    setEditingProduct({ ...editingProduct, variants: updated });
                                  }}
                                  className="hr-input text-xs w-20 py-1"
                                />
                              </td>
                              <td className="py-2 px-3">
                                <input
                                  type="text"
                                  value={variant.sku || ''}
                                  onChange={e => {
                                    const updated = [...editingProduct.variants];
                                    updated[idx] = { ...updated[idx], sku: e.target.value };
                                    setEditingProduct({ ...editingProduct, variants: updated });
                                  }}
                                  className="hr-input text-xs font-mono w-28 py-1"
                                />
                              </td>
                              <td className="py-2 px-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={variant.isActive !== false}
                                  onChange={e => {
                                    const updated = [...editingProduct.variants];
                                    updated[idx] = { ...updated[idx], isActive: e.target.checked };
                                    setEditingProduct({ ...editingProduct, variants: updated });
                                  }}
                                  className="accent-[#2F941B] w-4 h-4 cursor-pointer"
                                />
                              </td>
                              <td className="py-2 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingProduct(prev => ({
                                      ...prev,
                                      variants: prev.variants.filter((_, i) => i !== idx)
                                    }))
                                  }
                                  className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                                  title="Remove variation"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-neutral-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="btn-secondary px-4 py-2 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="btn-primary px-5 py-2 text-xs cursor-pointer"
                  >
                    {editSaving ? 'Saving...' : 'Save Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Custom Colour Picker Modal with OK / Cancel */}
        <ColorPickerModal
          isOpen={colorPickerState.open}
          initialColor={
            colorPickerState.variantIndex !== null && editingProduct?.variants?.[colorPickerState.variantIndex]
              ? editingProduct.variants[colorPickerState.variantIndex].color
              : '#000000'
          }
          initialName={
            colorPickerState.variantIndex !== null && editingProduct?.variants?.[colorPickerState.variantIndex]
              ? editingProduct.variants[colorPickerState.variantIndex].colorName
              : ''
          }
          onCancel={() => setColorPickerState({ open: false, variantIndex: null })}
          onApply={(hex, name) => {
            if (colorPickerState.variantIndex !== null && editingProduct) {
              const updated = [...editingProduct.variants];
              updated[colorPickerState.variantIndex] = {
                ...updated[colorPickerState.variantIndex],
                color: hex,
                colorName: name || hex
              };
              setEditingProduct({ ...editingProduct, variants: updated });
            }
            setColorPickerState({ open: false, variantIndex: null });
          }}
        />
      </div>
    </div>
  );
}
