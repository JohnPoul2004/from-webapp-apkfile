import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Trash2,
  Edit,
  Eye,
  Calendar,
  Clock,
  Globe,
  Lock,
  MoreVertical,
  Bell,
  BellRing,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Upload,
  Link2,
  RotateCcw,
  Film,
  Newspaper,
  BarChart3,
  HelpCircle,
  Layers,
  Sparkles,
  Search,
  ExternalLink,
  MapPin,
  Check,
  AlertTriangle,
  CheckCircle,
  UploadCloud,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  AtSign,
  User,
  ShoppingCart,
  CreditCard,
  Tag,
  Truck,
  ArrowLeft,
  CheckSquare,
  Square,
  Share2,
  Copy
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy
} from 'firebase/firestore';
import { db } from '../firebase';
import { PageItem, EventItem, SubTab, QuotaTierName, UserProfile, ProductItem, CartItem, OrderItem } from '../types';
import { QUOTA_TIERS, getQuotaResetDate, isQuotaLimitExceeded } from '../data/quotaTiers';
import { readFileAsOptimizedDataUrl, optimizePayloadForFirestore } from '../utils/imageHelper';
import { handleFirestoreError, OperationType, isPermissionDeniedError, calculateDaysRemaining } from '../utils/firestoreHelper';
import UpgradePlanButton from './UpgradePlanButton';
import { logActivity } from '../utils/activityLogger';
import { getCompactDateTime, parseDate, getPublishedAndEditedDateTime } from '../utils/dateHelper';
import { HighlightText } from './HighlightText';
import { getUserCollaborationRole } from '../utils/collaborationHelper';
import PageEventDetailView from './PageEventDetailView';


interface PagesEventsManagerProps {
  type: 'Pages' | 'Events' | 'Shopping' | 'Products';
  currentUser: FirebaseUser;
  currentUserProfile?: UserProfile | null;
  onActionNotice: (msg: string) => void;
  onSelectTier?: () => void;
  userPages?: PageItem[];
  userEvents?: EventItem[];
  onRefreshData?: () => void;
  quotaCounts?: {
    videos: number;
    news: number;
    photos: number;
    polls: number;
    quiz: number;
    pages: number;
    events: number;
  };
  activeTier?: QuotaTierName;
}
const DEFAULT_PRODUCT_PHOTO = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60';

export interface ViewShoppingModalProps {
  product: ProductItem;
  onClose: () => void;
  onAddToCart: (quantity: number) => void;
  onCheckout: (quantity: number) => void;
}

export function ViewShoppingModal({
  product,
  onClose,
  onAddToCart,
  onCheckout
}: ViewShoppingModalProps) {
  const [quantity, setQuantity] = useState(1);

  const formattedPrice = useMemo(() => {
    const raw = String(product.pricing || '').trim();
    if (raw.startsWith('$') || raw.startsWith('₱') || raw.startsWith('€') || raw.startsWith('£')) {
      return raw;
    }
    const num = parseFloat(raw) || 0;
    return `₱${num.toFixed(2)}`;
  }, [product.pricing]);

  return (
    <div className="fixed inset-0 z-50 bg-zinc-50 dark:bg-zinc-950 flex flex-col w-full h-full min-h-0 overflow-hidden animate-in fade-in duration-150">
      {/* Header - Full Section */}
      <div className="w-full bg-white dark:bg-zinc-900 border-b border-zinc-200/90 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3 shrink-0 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="p-2 sm:px-2.5 sm:py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-black flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-98 shrink-0"
            title="Back to Shopping"
            aria-label="Back to Shopping"
          >
            <ArrowLeft size={16} className="stroke-[2.5]" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider border border-emerald-200 dark:border-emerald-800">
                Shopping Product
              </span>
              <span className="text-xs text-zinc-400 font-bold hidden sm:inline">• 1:1 Square</span>
            </div>
            <h1 className="font-extrabold text-sm sm:text-base md:text-lg text-zinc-900 dark:text-zinc-50 truncate max-w-[240px] sm:max-w-md md:max-w-xl">
              {product.title}
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer shrink-0 min-h-[36px] min-w-[36px] flex items-center justify-center"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>

      {/* Full Section Body */}
      <div className="flex-1 w-full overflow-y-auto min-h-0 bg-zinc-50/60 dark:bg-zinc-950">
        <div className="max-w-2xl lg:max-w-3xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {/* 1:1 PHOTO */}
          <div className="w-full max-w-[360px] mx-auto aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 shadow-md">
            <img
              src={product.photo || DEFAULT_PRODUCT_PHOTO}
              alt={product.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_PHOTO;
              }}
            />
          </div>

          {/* TITLE & PRICING */}
          <div className="space-y-2 bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <h3 className="text-lg sm:text-2xl font-black text-zinc-900 dark:text-zinc-50 leading-snug">
                {product.title}
              </h3>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                {formattedPrice}
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {product.tag && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-bold text-zinc-600 dark:text-zinc-400">
                  <Tag size={11} />
                  <span>#{product.tag}</span>
                </span>
              )}
              {product.visibility && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold border border-emerald-200/50 dark:border-emerald-800/40">
                  <Globe size={11} />
                  <span>{product.visibility}</span>
                </span>
              )}
              {product.pageLocation && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-200/60 dark:border-purple-800/40">
                  <Layers size={11} />
                  <span>Page: {product.pageLocation}</span>
                </span>
              )}
              {product.eventLocation && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-xs font-bold border border-amber-200/60 dark:border-amber-800/40">
                  <Calendar size={11} />
                  <span>Event: {product.eventLocation}</span>
                </span>
              )}
            </div>

            {(() => {
              const { publishedText, editedText } = getPublishedAndEditedDateTime(product);
              if (!publishedText && !editedText) return null;
              return (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400 pt-1 tabular-nums">
                  {publishedText && <span>Published: {publishedText}</span>}
                  {publishedText && editedText && <span aria-hidden="true">&middot;</span>}
                  {editedText && <span>Edited: {editedText}</span>}
                </div>
              );
            })()}
          </div>

          {/* DESCRIPTION */}
          <div className="space-y-1.5 bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-2xs">
            <h5 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
              Description
            </h5>
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {product.description || 'No description provided.'}
            </div>
          </div>

          {/* QUANTITY SELECTOR */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-2xs">
            <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              Quantity
            </span>
            <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-white dark:hover:bg-zinc-700 font-bold transition-colors cursor-pointer"
              >
                -
              </button>
              <span className="w-8 text-center text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-white dark:hover:bg-zinc-700 font-bold transition-colors cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {/* BUTTONS: "Add the Cart" + "Checkout" */}
          <div className="p-4 sm:p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col sm:flex-row items-center gap-3 shadow-2xs">
            <button
              type="button"
              id="btn-add-the-cart"
              onClick={() => {
                onAddToCart(quantity);
                onClose();
              }}
              className="w-full sm:w-1/2 py-3 px-4 rounded-xl text-xs font-black text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 shadow-2xs transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
            >
              <ShoppingCart size={15} />
              <span>Add the Cart</span>
            </button>

            <button
              type="button"
              id="btn-checkout"
              onClick={() => {
                onCheckout(quantity);
              }}
              className="w-full sm:w-1/2 py-3 px-4 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-xs transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
            >
              <CreditCard size={15} />
              <span>Checkout (Require Credit Card)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface CheckoutModalProps {
  currentUser: FirebaseUser | null;
  currentUserProfile?: UserProfile | null;
  directProduct: ProductItem;
  directQuantity: number;
  onClose: () => void;
  onSuccess: (order: OrderItem) => void;
}

export function CheckoutModal({
  currentUser,
  currentUserProfile,
  directProduct,
  directQuantity,
  onClose,
  onSuccess
}: CheckoutModalProps) {
  const uid = currentUser?.uid;

  const [customerName, setCustomerName] = useState(
    currentUserProfile?.fullName || currentUser?.displayName || 'Valued Customer'
  );
  const [shippingAddress, setShippingAddress] = useState(
    currentUserProfile?.billingAddress
      ? `${currentUserProfile.billingAddress.street}, ${currentUserProfile.billingAddress.city}`
      : '123 Main Street, Suite 400, New York, NY 10001'
  );
  const [paymentMethod] = useState<'Credit Card' | 'Cash on Delivery' | 'Digital Wallet'>('Credit Card');
  const [submitting, setSubmitting] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const handleCardNumberInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
    setCardNumber(formatted);
  };

  const handleExpiryInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      setExpiry(`${raw.slice(0, 2)}/${raw.slice(2)}`);
    } else {
      setExpiry(raw);
    }
  };

  const handleCvvInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCvv(raw);
  };

  const unitPrice = parseFloat(String(directProduct.pricing).replace(/[^0-9.]/g, '')) || 0;
  const subtotal = unitPrice * directQuantity;
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;

    const cleanCardNum = cardNumber.replace(/\s+/g, '');
    if (cleanCardNum.length < 15) {
      alert('Please enter a valid 15 or 16-digit Card Number');
      return;
    }
    if (expiry.length < 5) {
      alert('Please enter a valid Expiry Date (MM/YY)');
      return;
    }
    if (cvv.length < 3) {
      alert('Please enter a valid 3 or 4-digit CVV');
      return;
    }

    setSubmitting(true);

    try {
      const orderId = `ord_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const orderData: OrderItem = {
        id: orderId,
        items: [
          {
            productId: directProduct.id || 'prod',
            title: directProduct.title,
            photo: directProduct.photo || DEFAULT_PRODUCT_PHOTO,
            pricing: unitPrice,
            quantity: directQuantity
          }
        ],
        totalAmount: parseFloat(total.toFixed(2)),
        customerName: customerName.trim(),
        shippingAddress: shippingAddress.trim(),
        paymentMethod: paymentMethod,
        status: 'Confirmed',
        createdAt: serverTimestamp()
      };

      const orderDocRef = doc(db, 'users', uid, 'orders', orderId);
      await setDoc(orderDocRef, orderData);

      logActivity({
        action: 'CREATE',
        category: 'Shopping',
        title: `Placed Order #${orderId.slice(-6)} for "${directProduct.title}"`,
        details: `Total: ₱${total.toFixed(2)} | Qty: ${directQuantity} | Payment: ${paymentMethod}`,
        section: 'Shopping',
        userId: uid,
        userEmail: currentUser?.email || undefined,
        status: 'success'
      }).catch(() => {});

      onSuccess(orderData);
    } catch (err) {
      console.warn('Firestore order placement failed, saved locally:', err);
      const orderData: OrderItem = {
        id: `ord_${Date.now()}`,
        items: [
          {
            productId: directProduct.id || 'prod',
            title: directProduct.title,
            photo: directProduct.photo || DEFAULT_PRODUCT_PHOTO,
            pricing: unitPrice,
            quantity: directQuantity
          }
        ],
        totalAmount: parseFloat(total.toFixed(2)),
        status: 'Confirmed',
        createdAt: new Date().toISOString()
      };
      try {
        const raw = localStorage.getItem(`dmm_local_orders_${uid}`);
        const existing = raw ? JSON.parse(raw) : [];
        localStorage.setItem(`dmm_local_orders_${uid}`, JSON.stringify([orderData, ...existing]));
      } catch {}
      onSuccess(orderData);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <CreditCard size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-zinc-900 dark:text-zinc-100">
                  Checkout
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 flex items-center gap-1">
                  <Lock size={10} /> Require Credit Card
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                A valid credit card is required to place this order
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handlePlaceOrder} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-2xl flex items-center gap-3">
            <div className="w-14 h-14 aspect-square rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-800 shrink-0">
              <img
                src={directProduct.photo || DEFAULT_PRODUCT_PHOTO}
                alt={directProduct.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {directProduct.title}
              </h4>
              <p className="text-xs text-zinc-500">
                ₱{unitPrice.toFixed(2)} × {directQuantity} unit{directQuantity > 1 ? 's' : ''}
              </p>
            </div>
            <div className="text-sm font-black text-emerald-600 dark:text-emerald-400">
              ₱{subtotal.toFixed(2)}
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">
              Customer Name
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
              <Truck size={13} className="text-zinc-500" />
              <span>Shipping Address</span>
            </label>
            <textarea
              required
              rows={2}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none resize-none"
            />
          </div>

          <div className="space-y-2.5 border-t border-zinc-100 dark:border-zinc-800 pt-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5 uppercase tracking-wide">
                <CreditCard size={14} className="text-indigo-600 dark:text-indigo-400" />
                <span>Credit Card Details</span>
                <span className="text-rose-500 font-black">*</span>
              </label>
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white uppercase tracking-wider">
                Required
              </span>
            </div>

            <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-semibold">
              Payments are securely processed. Credit Card is required for checkout.
            </p>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[10.5px] font-bold text-zinc-700 dark:text-zinc-300">Card Number</span>
                <div className="flex gap-1 text-[8.5px] font-black text-zinc-400 dark:text-zinc-500">
                  <span>VISA</span> • <span>MC</span> • <span>AMEX</span> • <span>DISC</span>
                </div>
              </div>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={cardNumber}
                  onChange={handleCardNumberInput}
                  placeholder="1234 5678 9012 3456"
                  className="w-full pl-9 pr-3 py-2 text-xs font-mono tracking-wider bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all"
                />
                <CreditCard
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[10.5px] font-bold text-zinc-700 dark:text-zinc-300">Expiry Date</span>
                <input
                  type="text"
                  required
                  value={expiry}
                  onChange={handleExpiryInput}
                  placeholder="MM/YY"
                  maxLength={5}
                  className="w-full px-3 py-2 text-xs font-mono text-center bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10.5px] font-bold text-zinc-700 dark:text-zinc-300">CVV</span>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={cvv}
                    onChange={handleCvvInput}
                    placeholder="123"
                    maxLength={4}
                    className="w-full pl-3 pr-8 py-2 text-xs font-mono text-center bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all"
                  />
                  <Lock
                    size={13}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200 dark:border-zinc-700 space-y-1.5 text-xs">
            <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
              <span>Subtotal</span>
              <span>₱{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
              <span>Estimated Tax (8%)</span>
              <span>₱{tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
              <span>Shipping</span>
              <span className="text-emerald-600 font-bold">FREE</span>
            </div>
            <div className="border-t border-zinc-200 dark:border-zinc-700 pt-1.5 flex justify-between font-black text-zinc-900 dark:text-zinc-100 text-sm">
              <span>Total</span>
              <span className="text-emerald-600 dark:text-emerald-400">₱{total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Confirming Order...</span>
              </>
            ) : (
              <>
                <Check size={15} />
                <span>Confirm & Place Order (₱{total.toFixed(2)})</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function PagesEventsManager({
  type,
  currentUser,
  currentUserProfile,
  onActionNotice,
  onSelectTier,
  onRefreshData,
  quotaCounts,
  activeTier
}: PagesEventsManagerProps) {
  const isPages = type === 'Pages';
  const isEvents = type === 'Events';
  const isProducts = type === 'Products';
  const activeColName = isProducts ? 'products' : (isPages ? 'pages' : 'events');
  const deletedColName = isProducts ? 'deleted_product' : (isPages ? 'pages_deleted' : 'events_deleted');

  const [items, setItems] = useState<any[]>([]);
  const [deletedItems, setDeletedItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<any | null>(null);
  const [showDeletedModal, setShowDeletedModal] = useState(false);
  const [selectedViewItem, setSelectedViewItem] = useState<any | null>(null);
  const [visibilityModalItem, setVisibilityModalItem] = useState<any | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<{ product: ProductItem; quantity: number } | null>(null);

  // Active dropdown menu ID
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const handleOpenCreateModal = () => {
    const catKey = isPages ? 'pages' : 'events';
    if (isQuotaLimitExceeded(quotaCounts, activeTier, catKey)) {
      const resetDate = getQuotaResetDate();
      const formattedDate = resetDate.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      const formattedTime = resetDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
      onActionNotice(`Quota Limit Exceeded. Please upgrade your plan or reset the quota on ${formattedDate} at ${formattedTime}.`);
      return;
    }
    setItemToEdit(null);
    setShowCreateModal(true);
  };

  // Load items from Firestore
  const fetchItems = async () => {
    if (!currentUser) return;
    setLoading(true);
    setFetchError(null);
    try {
      const colRef = collection(db, 'users', currentUser.uid, activeColName);
      const snap = await getDocs(colRef);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setItems(list);
      try {
        localStorage.setItem(`dmm_local_${activeColName}_${currentUser.uid}`, JSON.stringify(list));
      } catch {}
    } catch (err: any) {
      console.warn('Failed to load cloud items:', err);
      // Fallback to local storage if permission denied or offline
      let loadedLocal = false;
      try {
        const raw = localStorage.getItem(`dmm_local_${activeColName}_${currentUser.uid}`);
        if (raw) {
          setItems(JSON.parse(raw));
          loadedLocal = true;
        }
      } catch {}
      if (!loadedLocal && !isPermissionDeniedError(err)) {
        setFetchError(`Unable to load ${isPages ? 'pages' : isEvents ? 'events' : 'items'}. Please try again.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedItems = async () => {
    if (!currentUser) return;
    try {
      const colRef = collection(db, 'users', currentUser.uid, deletedColName);
      const snap = await getDocs(colRef);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setDeletedItems(list);
      try {
        localStorage.setItem(`dmm_local_${deletedColName}_${currentUser.uid}`, JSON.stringify(list));
      } catch {}
    } catch (err: any) {
      console.warn('Failed to load deleted cloud items:', err);
      try {
        const raw = localStorage.getItem(`dmm_local_${deletedColName}_${currentUser.uid}`);
        if (raw) setDeletedItems(JSON.parse(raw));
      } catch {}
    }
  };

  useEffect(() => {
    fetchItems();
    fetchDeletedItems();
  }, [type, currentUser?.uid]);

  // Sync URL hash for Page Open Link and Event Open Link
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      const prefix = isPages ? '#page=' : '#event=';
      if (hash.startsWith(prefix)) {
        const idOrSlug = decodeURIComponent(hash.slice(prefix.length));
        const found = items.find(
          (it) =>
            it.id === idOrSlug ||
            it.username === idOrSlug ||
            it.pageUsername === idOrSlug ||
            (it.title && it.title.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 30) === idOrSlug)
        );
        if (found) {
          setSelectedViewItem(found);
        }
      }
    };
    if (items.length > 0) {
      handleHash();
    }
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [items, isPages]);

  const handleSelectViewItem = (item: any) => {
    setSelectedViewItem(item);
    const slug = item.username || item.pageUsername || (item.title ? item.title.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 30) : item.id);
    window.history.replaceState(null, '', `${window.location.pathname}#${isPages ? 'page' : 'event'}=${encodeURIComponent(item.id || slug)}`);
  };

  const handleCloseViewItem = () => {
    setSelectedViewItem(null);
    setCheckoutProduct(null);
    if (window.location.hash.startsWith('#page=') || window.location.hash.startsWith('#event=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  // Click outside to dismiss more menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.card-more-menu-container')) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Delete / Trash Action
  const handleMoveToTrash = async (item: any) => {
    setActiveMenuId(null);
    if (!currentUser) return;
    const itemToTrash = {
      ...item,
      deletedAt: new Date().toISOString(),
      isDeleted: true
    };

    try {
      // 1. Write to deleted collection
      const delDocRef = doc(db, 'users', currentUser.uid, deletedColName, item.id);
      await setDoc(delDocRef, { ...itemToTrash, deletedAt: serverTimestamp() }, { merge: true });

      // 2. Delete from active collection
      await deleteDoc(doc(db, 'users', currentUser.uid, activeColName, item.id));
    } catch (err) {
      console.warn('Firestore error moving to trash:', err);
    }

    // Log Deletion
    logActivity({
      action: 'DELETE',
      category: isPages ? 'Pages' : 'Events',
      title: `Moved ${isPages ? 'Page' : 'Event'} "${item.title || 'Item'}" to Trash`,
      details: `Scheduled for permanent deletion in 100 days`,
      section: isPages ? 'Pages' : 'Events',
      userId: currentUser.uid,
      userEmail: currentUser.email || undefined,
      status: 'warning'
    }).catch(() => {});

    // Update local state
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    setDeletedItems((prev) => [itemToTrash, ...prev.filter((i) => i.id !== item.id)]);

    try {
      const curList = items.filter((i) => i.id !== item.id);
      localStorage.setItem(`dmm_local_${activeColName}_${currentUser.uid}`, JSON.stringify(curList));
    } catch {}

    onActionNotice(`Deleted ${isPages ? 'Page' : 'Event'} "${item.title || 'Item'}".`);
    if (onRefreshData) onRefreshData();
  };

  // Restore from Trash
  const handleRestoreItem = async (item: any, silent = false) => {
    if (!currentUser) return;
    const itemToRestore = {
      ...item,
      isDeleted: false,
      restoredAt: new Date().toISOString()
    };
    delete itemToRestore.deletedAt;

    try {
      const activeDocRef = doc(db, 'users', currentUser.uid, activeColName, item.id);
      await setDoc(activeDocRef, { ...itemToRestore, restoredAt: serverTimestamp() }, { merge: true });

      await deleteDoc(doc(db, 'users', currentUser.uid, deletedColName, item.id));
    } catch (err) {
      console.warn('Firestore error restoring item:', err);
    }

    setDeletedItems((prev) => prev.filter((i) => i.id !== item.id));
    setItems((prev) => [itemToRestore, ...prev.filter((i) => i.id !== item.id)]);

    try {
      const curList = [itemToRestore, ...items.filter((i) => i.id !== item.id)];
      localStorage.setItem(`dmm_local_${activeColName}_${currentUser.uid}`, JSON.stringify(curList));
    } catch {}

    if (!silent) {
      onActionNotice(`${isPages ? 'Page' : 'Event'} "${item.title || 'Item'}" restored successfully!`);
    }
    if (onRefreshData) onRefreshData();
  };

  // Permanent Delete
  const handlePermanentDelete = async (item: any, silent = false) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid, deletedColName, item.id));
    } catch (err) {
      console.warn('Firestore permanent delete error:', err);
    }

    setDeletedItems((prev) => prev.filter((i) => i.id !== item.id));
    if (!silent) {
      onActionNotice(`${isPages ? 'Page' : 'Event'} permanently deleted.`);
    }
  };

  const handleShareItemLink = async (item: any) => {
    setActiveMenuId(null);
    const slug = item.username || item.pageUsername || item.id;
    const url = `${window.location.origin}${window.location.pathname}#${isPages ? 'page' : 'event'}=${encodeURIComponent(item.id || slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      onActionNotice(`${isPages ? 'Page' : 'Event'} link copied to clipboard!`);
    } catch {
      onActionNotice(`${isPages ? 'Page' : 'Event'} link: ${url}`);
    }
  };

  // Toggle Remind Me for Event
  const handleToggleReminder = async (item: any) => {
    if (!currentUser) return;
    const nextState = !item.isReminded;
    const updated = { ...item, isReminded: nextState };

    try {
      const docRef = doc(db, 'users', currentUser.uid, 'events', item.id);
      await setDoc(docRef, { isReminded: nextState }, { merge: true });
    } catch (err) {
      console.warn('Failed to update reminder in Firestore:', err);
    }

    // Log Reminder Toggle
    logActivity({
      action: 'STATUS_CHANGE',
      category: 'Events',
      title: `${nextState ? 'Set' : 'Removed'} reminder for Event "${item.title}"`,
      details: `${item.startDate || ''} ${item.startTime || ''}`,
      section: 'Events',
      userId: currentUser.uid,
      userEmail: currentUser.email || undefined,
      status: 'info'
    }).catch(() => {});

    setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
    if (selectedViewItem?.id === item.id) {
      setSelectedViewItem(updated);
    }

    if (nextState) {
      onActionNotice(`Reminder set for "${item.title}" (${item.startDate} at ${item.startTime})!`);
    } else {
      onActionNotice(`Reminder canceled for "${item.title}".`);
    }
  };

  // Quick Visibility Update
  const handleSaveVisibility = async (itemId: string, newVisibility: string) => {
    if (!currentUser) return;
    try {
      const docRef = doc(db, 'users', currentUser.uid, activeColName, itemId);
      await setDoc(docRef, { visibility: newVisibility, updatedAt: serverTimestamp() }, { merge: true });
    } catch (err) {
      console.warn('Failed to update visibility in Firestore:', err);
    }

    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, visibility: newVisibility } : i))
    );
    if (selectedViewItem?.id === itemId) {
      setSelectedViewItem((prev: any) => ({ ...prev, visibility: newVisibility }));
    }
    setVisibilityModalItem(null);
    onActionNotice(`Visibility updated to "${newVisibility}" for ${isPages ? 'Page' : 'Event'}.`);
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => {
      const tagsStr = Array.isArray(it.tags) ? it.tags.join(' ').toLowerCase() : '';
      const categoryStr = String(it.category || '').toLowerCase();
      const ownerOrOrganizer = [
        it.creatorDisplayName,
        it.ownerName,
        it.owner,
        it.organizer,
        it.creatorUsername,
        it.username,
        it.pageUsername
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      const locationStr = [it.eventLocation, it.location, it.pageLocation]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return (
        String(it.title || '').toLowerCase().includes(q) ||
        String(it.description || '').toLowerCase().includes(q) ||
        String(it.visibility || '').toLowerCase().includes(q) ||
        categoryStr.includes(q) ||
        tagsStr.includes(q) ||
        ownerOrOrganizer.includes(q) ||
        locationStr.includes(q)
      );
    });
  }, [items, searchQuery]);

  if (selectedViewItem) {
    return (
      <div className="flex-1 flex flex-col h-full min-h-0 bg-slate-50 dark:bg-[#09090B] overflow-hidden relative">
        <PageEventDetailView
          type={type}
          item={selectedViewItem}
          allItems={items}
          currentUser={currentUser}
          currentUserProfile={currentUserProfile}
          onClose={handleCloseViewItem}
          onSelectItem={handleSelectViewItem}
          onEdit={() => {
            const it = selectedViewItem;
            setItemToEdit(it);
            setShowCreateModal(true);
          }}
          onToggleReminder={() => handleToggleReminder(selectedViewItem)}
          onOpenVisibility={() => {
            const it = selectedViewItem;
            setVisibilityModalItem(it);
          }}
          onActionNotice={onActionNotice}
          onRefreshData={onRefreshData}
          onDeleteMain={(it) => handleMoveToTrash(it)}
          onOpenCheckout={(product, quantity) => setCheckoutProduct({ product, quantity })}
        />

        {/* CREATE / EDIT MODAL FROM DETAIL VIEW */}
        {showCreateModal && (
          <CreateEditItemModal
            type={type}
            itemToEdit={itemToEdit}
            existingItems={items}
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            quotaCounts={quotaCounts}
            activeTier={activeTier}
            onSelectTier={onSelectTier}
            onClose={() => {
              setShowCreateModal(false);
              setItemToEdit(null);
            }}
            onSuccess={(savedItem, isEdit) => {
              setShowCreateModal(false);
              setItemToEdit(null);
              setSelectedViewItem(savedItem);
              if (isEdit) {
                setItems((prev) => prev.map((i) => (i.id === savedItem.id ? savedItem : i)));
                if (onActionNotice) onActionNotice(`${isPages ? 'Page' : 'Event'} "${savedItem.title}" updated successfully!`);
              } else {
                setItems((prev) => [savedItem, ...prev]);
                if (onActionNotice) onActionNotice(`${isPages ? 'Page' : 'Event'} "${savedItem.title}" created successfully in Firestore!`);
              }
              if (onRefreshData) onRefreshData();
            }}
          />
        )}

        {/* VISIBILITY CHANGE POPUP FROM DETAIL VIEW */}
        {visibilityModalItem && (
          <VisibilityChangeModal
            type={type}
            item={visibilityModalItem}
            onClose={() => setVisibilityModalItem(null)}
            onSave={(newVisibility) => handleSaveVisibility(visibilityModalItem.id, newVisibility)}
          />
        )}

        {/* CHECKOUT MODAL FROM INLINE PRODUCT VIEW */}
        {checkoutProduct && (
          <CheckoutModal
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            directProduct={checkoutProduct.product}
            directQuantity={checkoutProduct.quantity}
            onClose={() => setCheckoutProduct(null)}
            onSuccess={(order) => {
              const title = order.items?.[0]?.title || checkoutProduct.product.title || 'item';
              setCheckoutProduct(null);
              onActionNotice(`Order placed successfully for "${title}"!`);
              window.dispatchEvent(new Event('dmm-order-placed'));
            }}
          />
        )}
      </div>
    );
  }

  const sectionLabelPlural = isPages ? 'Pages' : isEvents ? 'Events' : 'Products';
  const sectionLabelSingular = isPages ? 'Page' : isEvents ? 'Event' : 'Product';
  const createTooltip = `Create ${sectionLabelSingular}`;
  const deletedTooltip = `Deleted ${sectionLabelPlural}`;

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-slate-50 dark:bg-[#09090B] overflow-hidden theme-chrome-transition">
      {/* Top Section Header & Toolbar */}
      <div className="bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#1E293B] px-4 sm:px-6 py-4 shrink-0 theme-chrome-transition">
        <div className="max-w-7xl mx-auto flex flex-col gap-3.5">
          {/* Section Title Row */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/30 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              {isPages ? <Layers size={18} /> : isEvents ? <Calendar size={18} /> : <ShoppingCart size={18} />}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] leading-tight tracking-tight">
                {sectionLabelPlural}
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-medium truncate">
                {isPages
                  ? 'Organize and manage your custom workspace pages, visibility, and linked media'
                  : isEvents
                  ? 'Schedule and manage your community events, locations, and live broadcasts'
                  : 'Manage your storefront listings and product catalog'}
              </p>
            </div>
          </div>

          {/* Horizontal Toolbar: 1. Search -> 2. Create (icon-only) -> 3. Deleted (icon-only) */}
          <div className="flex items-center gap-2 sm:gap-2.5 w-full">
            {/* 1. Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8] pointer-events-none"
              />
              <input
                type="text"
                id={`search-${type.toLowerCase()}-input`}
                placeholder={`Search ${sectionLabelPlural}...`}
                aria-label={`Search ${sectionLabelPlural}`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-9 text-xs sm:text-sm bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#60A5FA] focus:border-transparent transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200/70 dark:hover:bg-[#334155] transition-colors cursor-pointer"
                  aria-label={`Clear ${sectionLabelPlural.toLowerCase()} search`}
                  title="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* 2. Create Button (Icon-only) */}
            <div className="relative group/create shrink-0">
              <button
                type="button"
                id={`btn-create-${type.toLowerCase()}`}
                onClick={handleOpenCreateModal}
                aria-label={createTooltip}
                title={createTooltip}
                className="h-10 w-10 min-w-[40px] rounded-xl border border-[#BFDBFE] dark:border-[#3B82F6]/40 bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/70 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA] shadow-2xs"
              >
                <Plus size={18} className="stroke-[2.25]" />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none opacity-0 translate-y-1 group-hover/create:opacity-100 group-hover/create:translate-y-0 group-focus-within/create:opacity-100 group-focus-within/create:translate-y-0 transition-all duration-150 absolute right-0 top-full mt-2 z-40 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200 dark:border-[#334155] shadow-md"
              >
                {createTooltip}
              </span>
            </div>

            {/* 3. Deleted Button (Icon-only) */}
            <div className="relative group/deleted shrink-0">
              <button
                type="button"
                id={`btn-deleted-${type.toLowerCase()}`}
                onClick={() => {
                  fetchDeletedItems();
                  setShowDeletedModal(true);
                }}
                aria-label={deletedTooltip}
                title={deletedTooltip}
                className="h-10 w-10 min-w-[40px] rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA] shadow-2xs"
              >
                <Trash2 size={17} />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none opacity-0 translate-y-1 group-hover/deleted:opacity-100 group-hover/deleted:translate-y-0 group-focus-within/deleted:opacity-100 group-focus-within/deleted:translate-y-0 transition-all duration-150 absolute right-0 top-full mt-2 z-40 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200 dark:border-[#334155] shadow-md"
              >
                {deletedTooltip}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 min-h-0">
        <div className="max-w-7xl mx-auto h-full">
          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3">
              <Loader2 size={26} className="animate-spin text-[#2563EB] dark:text-[#60A5FA]" />
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-medium">
                Loading {sectionLabelPlural.toLowerCase()}...
              </p>
            </div>
          ) : fetchError ? (
            <div className="min-h-[320px] flex flex-col items-center justify-center p-8 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 flex items-center justify-center mb-3">
                <AlertCircle size={22} />
              </div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Failed to load {sectionLabelPlural.toLowerCase()}
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-sm">
                {fetchError}
              </p>
              <button
                type="button"
                onClick={fetchItems}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            </div>
          ) : items.length === 0 ? (
            /* Empty Workspace State (No duplicate Create or Deleted buttons) */
            <div className="min-h-[340px] flex flex-col items-center justify-center p-8 bg-white dark:bg-[#0F172A] border border-dashed border-slate-300 dark:border-[#334155] rounded-2xl text-center max-w-xl mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 border border-[#BFDBFE] dark:border-[#3B82F6]/30 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center mb-4">
                {isPages ? <Layers size={28} /> : isEvents ? <Calendar size={28} /> : <ShoppingCart size={28} />}
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                No {sectionLabelPlural} Created Yet
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mt-1.5 leading-relaxed">
                {isPages
                  ? 'Use the + button in the toolbar above to create a page and organize your videos, shorts, news, photos, polls, and quizzes.'
                  : isEvents
                  ? 'Use the + button in the toolbar above to schedule an event with dates, locations, and community reminders.'
                  : 'Use the + button in the toolbar above to add a product listing to your catalog.'}
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            /* No Search Results State */
            <div className="min-h-[300px] flex flex-col items-center justify-center p-8 bg-white dark:bg-[#0F172A] border border-dashed border-slate-300 dark:border-[#334155] rounded-2xl text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center mb-3">
                <Search size={22} />
              </div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                No matching {sectionLabelPlural.toLowerCase()} found
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mt-1">
                No {sectionLabelPlural.toLowerCase()} matched &ldquo;{searchQuery}&rdquo;. Try a different keyword or clear the search filter.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200 dark:border-[#334155] transition-colors cursor-pointer"
              >
                <X size={13} />
                <span>Clear Search</span>
              </button>
            </div>
          ) : (
            /* Cards Grid */
            <motion.div
              key={`${type}-${searchQuery}`}
              initial="hidden"
              animate="show"
              variants={{
                hidden: { opacity: 0 },
                show: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.04,
                    delayChildren: 0.02
                  }
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5"
            >
              {filteredItems.map((item) => {
                const isEvent = !isPages && !isProducts;
                const isPublished = item.visibility === 'Published' || item.visibility === 'Public';

                return (
                  <motion.div
                    key={item.id}
                    id={`card-${item.id}`}
                    variants={{
                      hidden: { opacity: 0, y: 12, scale: 0.98 },
                      show: {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        transition: {
                          duration: 0.24,
                          ease: [0.22, 1, 0.36, 1]
                        }
                      }
                    }}
                    whileHover={{ y: -2, transition: { duration: 0.16, ease: 'easeOut' } }}
                    className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl overflow-hidden shadow-2xs hover:shadow-md dark:hover:border-[#334155] transition-all flex flex-col group relative"
                  >
                    {/* Cover Photo Header */}
                    <div className="relative h-44 bg-slate-100 dark:bg-[#1E293B] overflow-hidden shrink-0">
                      <img
                        src={
                          item.coverPhoto ||
                          'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60'
                        }
                        alt={item.title || 'Cover'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />

                      {/* Visibility Badge */}
                      <div className="absolute top-3 left-3">
                        <button
                          type="button"
                          onClick={() => setVisibilityModalItem(item)}
                          title="Click to change visibility"
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md flex items-center gap-1.5 shadow-2xs transition-transform hover:scale-105 cursor-pointer ${
                            isPublished
                              ? 'bg-emerald-600/90 text-white border border-emerald-400/40'
                              : 'bg-slate-800/90 text-slate-200 border border-slate-600/40'
                          }`}
                        >
                          {isPublished ? <Globe size={11} /> : <Lock size={11} />}
                          <span>{item.visibility || (isPages ? 'Published' : 'Public')}</span>
                        </button>
                      </div>

                      {/* More Menu Button */}
                      <div className="absolute top-3 right-3 card-more-menu-container">
                        <button
                          type="button"
                          id={`btn-menu-${item.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === item.id ? null : item.id);
                          }}
                          aria-label="More options"
                          title="More options"
                          className="p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md transition-colors cursor-pointer"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {/* Dropdown Menu */}
                        {activeMenuId === item.id && (
                          <div className="absolute right-0 top-9 w-48 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl shadow-xl py-1.5 z-20 animate-in fade-in zoom-in-95 duration-100">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                handleSelectViewItem(item);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#1E293B] flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                              <Eye size={14} className="text-[#64748B] dark:text-[#94A3B8]" />
                              <span>View {sectionLabelSingular}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                setItemToEdit(item);
                                setShowCreateModal(true);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#1E293B] flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                              <Edit size={14} className="text-[#64748B] dark:text-[#94A3B8]" />
                              <span>Edit {sectionLabelSingular}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleShareItemLink(item)}
                              className="w-full px-3.5 py-2 text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#1E293B] flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                              <Share2 size={14} className="text-[#64748B] dark:text-[#94A3B8]" />
                              <span>Share Link</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                setVisibilityModalItem(item);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#1E293B] flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                              <Globe size={14} className="text-[#64748B] dark:text-[#94A3B8]" />
                              <span>Change Visibility</span>
                            </button>
                            <div className="my-1 border-t border-slate-100 dark:border-[#1E293B]" />
                            <button
                              type="button"
                              onClick={() => handleMoveToTrash(item)}
                              className="w-full px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                              <Trash2 size={14} />
                              <span>Delete {sectionLabelSingular}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Event Timing Banner overlay */}
                      {isEvent && (
                        <div className="absolute bottom-2.5 left-3 right-3 text-white text-[11px] font-semibold flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1 bg-black/55 px-2 py-0.5 rounded-md backdrop-blur-xs">
                            <Calendar size={12} className="text-amber-400" />
                            {item.startDate || 'TBA'}
                          </span>
                          <span className="flex items-center gap-1 bg-black/55 px-2 py-0.5 rounded-md backdrop-blur-xs">
                            <Clock size={12} className="text-amber-400" />
                            {item.startTime || 'TBA'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug line-clamp-1">
                          <HighlightText text={item.title || 'Untitled'} query={searchQuery} />
                        </h3>

                        {/* Pricing for Shopping */}
                        {isProducts && (
                          <div className="mt-2 mb-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
                              <Tag size={12} />
                              ₱{parseFloat(item.pricing || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                        )}

                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1.5 line-clamp-2 leading-relaxed min-h-[32px]">
                          {item.description || 'No description provided.'}
                        </p>

                        {/* Event Date Range & Location detailed info */}
                        {isEvent && (
                          <div className="mt-3 p-2.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155] text-[11px] space-y-1 text-[#475569] dark:text-[#CBD5E1]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Starts:</span>
                              <span className="truncate">{item.startDate} at {item.startTime}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Ends:</span>
                              <span className="truncate">{item.endDate} at {item.endTime}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Footer: View & Share */}
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E293B] flex items-center gap-2">
                        <button
                          type="button"
                          id={`btn-open-link-${item.id}`}
                          onClick={() => handleSelectViewItem(item)}
                          className="flex-1 py-2 px-3 text-xs font-bold rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs active:scale-98"
                        >
                          <ExternalLink size={13} className="stroke-[2.25]" />
                          <span>{isPages ? 'Open Page' : isEvents ? 'Open Event' : 'Open Product'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareItemLink(item)}
                          aria-label={`Share ${sectionLabelSingular}`}
                          title="Copy share link"
                          className="h-8 w-8 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-[#334155] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Share2 size={13} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </div>
      </div>

      {/* CREATE / EDIT MODAL */}
      {showCreateModal && (
        <CreateEditItemModal
          type={type}
          itemToEdit={itemToEdit}
          existingItems={items}
          currentUser={currentUser}
          currentUserProfile={currentUserProfile}
          quotaCounts={quotaCounts}
          activeTier={activeTier}
          onSelectTier={onSelectTier}
          onClose={() => {
            setShowCreateModal(false);
            setItemToEdit(null);
          }}
          onSuccess={(savedItem, isEdit) => {
            setShowCreateModal(false);
            setItemToEdit(null);
            if (isEdit) {
              setItems((prev) => prev.map((i) => (i.id === savedItem.id ? savedItem : i)));
              onActionNotice(`${isPages ? 'Page' : 'Event'} "${savedItem.title}" updated successfully!`);
            } else {
              setItems((prev) => [savedItem, ...prev]);
              onActionNotice(`${isPages ? 'Page' : 'Event'} "${savedItem.title}" created successfully in Firestore!`);
            }
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* VISIBILITY CHANGE POPUP */}
      {visibilityModalItem && (
        <VisibilityChangeModal
          type={type}
          item={visibilityModalItem}
          onClose={() => setVisibilityModalItem(null)}
          onSave={(newVisibility) => handleSaveVisibility(visibilityModalItem.id, newVisibility)}
        />
      )}

      {/* DELETED PAGES / EVENTS MODAL */}
      {showDeletedModal && (
        <DeletedItemsModal
          type={type}
          items={deletedItems}
          onClose={() => setShowDeletedModal(false)}
          onRestore={handleRestoreItem}
          onPermanentDelete={handlePermanentDelete}
        />
      )}
    </div>
  );
}

// -------------------------------------------------------------
// SUB-COMPONENT: CREATE / EDIT MODAL
// -------------------------------------------------------------
interface CreateEditItemModalProps {
  type: 'Pages' | 'Events' | 'Shopping' | 'Products';
  itemToEdit?: any;
  existingItems?: any[];
  currentUser: FirebaseUser;
  currentUserProfile?: UserProfile | null;
  quotaCounts?: {
    videos: number;
    news: number;
    photos: number;
    polls: number;
    quiz: number;
    pages: number;
    events: number;
    products?: number;
  };
  activeTier?: QuotaTierName;
  onClose: () => void;
  onSelectTier?: () => void;
  onSuccess: (savedItem: any, isEdit: boolean) => void;
}

function CreateEditItemModal({
  type,
  itemToEdit,
  existingItems = [],
  currentUser,
  currentUserProfile,
  quotaCounts,
  activeTier,
  onClose,
  onSelectTier,
  onSuccess
}: CreateEditItemModalProps) {
  const isPages = type === 'Pages';
  const isProducts = type === 'Products';
  const isEditing = Boolean(itemToEdit);
  const activeColName = isProducts ? 'products' : (isPages ? 'pages' : 'events');

  const [pricing, setPricing] = useState<string>(itemToEdit?.pricing ? String(itemToEdit.pricing) : '10.00');

  const effectiveCreatorUsername =
    currentUserProfile?.username ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'user');
  const creatorDisplayName =
    currentUserProfile?.fullName ||
    currentUser?.displayName ||
    effectiveCreatorUsername;

  const defaultCoverPlaceholder = isPages
    ? 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80'
    : 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200&auto=format&fit=crop&q=80';

  const [title, setTitle] = useState(itemToEdit?.title || '');
  const [pageUsername, setPageUsername] = useState<string>(() => {
    if (itemToEdit?.username) return itemToEdit.username.replace(/^@/, '');
    if (itemToEdit?.pageUsername) return itemToEdit.pageUsername.replace(/^@/, '');
    if (itemToEdit?.title) {
      return itemToEdit.title.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 30);
    }
    return '';
  });
  const [isUsernameCustomized, setIsUsernameCustomized] = useState<boolean>(
    Boolean(itemToEdit?.username || itemToEdit?.pageUsername)
  );

  // Duplicate checks against other items (excluding the one being edited)
  const otherItems = (existingItems || []).filter((it: any) => it.id !== itemToEdit?.id);

  const trimmedTitle = title.trim();
  const isTitleDuplicate = Boolean(
    trimmedTitle &&
    otherItems.some(
      (it: any) => (it.title || '').trim().toLowerCase() === trimmedTitle.toLowerCase()
    )
  );

  const cleanUsername = pageUsername.trim().toLowerCase().replace(/^@/, '');
  const isUsernameDuplicate = Boolean(
    cleanUsername &&
    otherItems.some((it: any) => {
      const existingHandle = (it.username || it.pageUsername || '').trim().toLowerCase().replace(/^@/, '');
      return existingHandle === cleanUsername;
    })
  );
  const [description, setDescription] = useState(itemToEdit?.description || '');
  const [coverPhoto, setCoverPhoto] = useState<string>(
    itemToEdit?.coverPhoto || defaultCoverPlaceholder
  );
  const [visibility, setVisibility] = useState<string>(
    itemToEdit?.visibility || (isPages ? 'Published' : 'Public')
  );
  const [tags, setTags] = useState<string[]>(Array.isArray(itemToEdit?.tags) ? itemToEdit.tags : []);

  // Events fields
  const [startDate, setStartDate] = useState(
    itemToEdit?.startDate || new Date().toISOString().split('T')[0]
  );
  const [startTime, setStartTime] = useState(itemToEdit?.startTime || '09:00');
  const [endDate, setEndDate] = useState(
    itemToEdit?.endDate || new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [endTime, setEndTime] = useState(itemToEdit?.endTime || '18:00');

  // Cover photo upload states
  const [coverUploadMode, setCoverUploadMode] = useState<'upload' | 'url' | 'presets'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [coverFileName, setCoverFileName] = useState<string>('');
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Curated presets for quick styling
  const coverPresets = isPages
    ? [
        { label: 'Creative Studio', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80' },
        { label: 'Tech & Code', url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80' },
        { label: 'Abstract Wave', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&auto=format&fit=crop&q=80' },
        { label: 'Dark Modern', url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=1200&auto=format&fit=crop&q=80' }
      ]
    : [
        { label: 'Live Stage Gala', url: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200&auto=format&fit=crop&q=80' },
        { label: 'Concert Festival', url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&auto=format&fit=crop&q=80' },
        { label: 'Tech Summit', url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=80' },
        { label: 'Celebration', url: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=1200&auto=format&fit=crop&q=80' }
      ];

  const processImageFile = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP, GIF).');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const dataUrl = await readFileAsOptimizedDataUrl(file);
      setCoverPhoto(dataUrl);
      setCoverFileName(file.name);
    } catch (err: any) {
      setError('Failed to process image file. Please try another image.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processImageFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processImageFile(file);
    }
  };

  const handleApplyUrl = () => {
    if (urlInput.trim()) {
      setCoverPhoto(urlInput.trim());
      setCoverFileName('External Image URL');
      setUrlInput('');
      setCoverUploadMode('upload');
    }
  };

  const handleSelectPreset = (presetUrl: string, label: string) => {
    setCoverPhoto(presetUrl);
    setCoverFileName(`Preset: ${label}`);
    setCoverUploadMode('upload');
  };

  const handleResetCover = () => {
    setCoverPhoto(defaultCoverPlaceholder);
    setCoverFileName('');
    setUrlInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedTitle) {
      setError(`Please provide a ${isPages ? 'Page Name' : 'Event Title'}.`);
      return;
    }

    if (!cleanUsername) {
      setError(`Please provide a ${isPages ? 'Page Username' : 'Handle'}.`);
      return;
    }

    if (isTitleDuplicate) {
      setError(`The ${isPages ? 'Page Name' : 'Event Title'} "${trimmedTitle}" already exists. Please choose a unique name.`);
      return;
    }

    if (isUsernameDuplicate) {
      setError(`The Username handle "@${cleanUsername}" already exists. Please choose a different username.`);
      return;
    }

    if (!isEditing) {
      const catKey = isPages ? 'pages' : 'events';
      if (isQuotaLimitExceeded(quotaCounts, activeTier, catKey)) {
        const resetDate = getQuotaResetDate();
        const formattedDate = resetDate.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
        const formattedTime = resetDate.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        });
        setError(`Quota Limit Exceeded. Please upgrade your plan or wait for the automatic monthly reset on ${formattedDate} at ${formattedTime}.`);
        return;
      }
    }

    setSaving(true);
    setError('');

    try {
      // Check latest Firestore documents for duplicate Page Name and Username
      try {
        const colRef = collection(db, 'users', currentUser.uid, activeColName);
        const snap = await getDocs(colRef);
        const cloudDocs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((d: any) => d.id !== itemToEdit?.id);

        const isCloudTitleDup = cloudDocs.some(
          (d: any) => (d.title || '').trim().toLowerCase() === trimmedTitle.toLowerCase()
        );
        if (isCloudTitleDup) {
          setSaving(false);
          setError(`The ${isPages ? 'Page Name' : 'Event Title'} "${trimmedTitle}" already exists. Please choose a unique name.`);
          return;
        }

        const isCloudUsernameDup = cloudDocs.some((d: any) => {
          const h = (d.username || d.pageUsername || '').trim().toLowerCase().replace(/^@/, '');
          return h === cleanUsername;
        });
        if (isCloudUsernameDup) {
          setSaving(false);
          setError(`The Username handle "@${cleanUsername}" already exists. Please choose a different username.`);
          return;
        }
      } catch (queryErr) {
        console.warn('Firestore uniqueness check query error:', queryErr);
      }

      const docId = itemToEdit?.id || `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const resolvedPageUsername = (
        pageUsername.trim() ||
        title.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 30) ||
        'page'
      ).replace(/^@/, '');

      let payload: any = {};
      if (isProducts) {
        payload = {
          id: docId,
          title: title.trim(),
          description: description.trim(),
          photo: coverPhoto.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60',
          pricing: pricing.trim() || '10.00',
          tags: tags,
          visibility: visibility,
          createdAt: itemToEdit?.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp()
        };
      } else {
        const resolvedPageUsername = (
          pageUsername.trim() ||
          title.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 30) ||
          'page'
        ).replace(/^@/, '');

        payload = {
          coverPhoto: coverPhoto.trim(),
          title: title.trim(),
          username: resolvedPageUsername,
          pageUsername: resolvedPageUsername,
          creatorUsername: effectiveCreatorUsername.replace(/^@/, ''),
          creatorDisplayName: creatorDisplayName,
          description: description.trim(),
          visibility: visibility,
          tags: tags,
          createdAt: itemToEdit?.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp()
        };

        if (!isPages) {
          payload = {
            ...payload,
            startDate: startDate || '',
            startTime: startTime || '',
            endDate: endDate || '',
            endTime: endTime || '',
            eventLocation: title.trim(),
            isReminded: itemToEdit?.isReminded || false
          };
        } else {
          payload.pageLocation = title.trim();
        }
      }

      const safePayload = await optimizePayloadForFirestore(payload);

      // Save to Firestore
      const docRef = doc(db, 'users', currentUser.uid, activeColName, docId);
      await setDoc(docRef, safePayload, { merge: true });

      // Log Create / Update
      logActivity({
        action: isEditing ? 'UPDATE' : 'CREATE',
        category: isPages ? 'Pages' : 'Events',
        title: `${isEditing ? 'Updated' : 'Created'} ${isPages ? 'Page' : 'Event'} "${title.trim()}"`,
        details: `Visibility: ${visibility}${!isPages && startDate ? ` | Starts: ${startDate} ${startTime}` : ''}`,
        section: isPages ? 'Pages' : 'Events',
        userId: currentUser.uid,
        userEmail: currentUser.email || undefined,
        status: 'success',
        metadata: {
          id: docId,
          type: isPages ? 'page' : 'event',
          visibility
        }
      }).catch(() => {});

      const finalItem = { id: docId, ...payload };
      onSuccess(finalItem, isEditing);
    } catch (err: any) {
      console.error('Save error:', err);
      setError(err.message || 'Failed to save to Firestore. Please check permissions.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl sm:rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 dark:border-[#1E293B] overflow-hidden my-auto flex flex-col max-h-[92vh] sm:max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-[#1E293B] flex items-start sm:items-center justify-between bg-slate-50/70 dark:bg-[#0F172A] shrink-0 gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/30 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shadow-xs shrink-0">
              {isPages ? <Layers size={18} /> : <Calendar size={18} />}
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC] leading-tight truncate">
                {isEditing ? `Edit ${isPages ? 'Page' : 'Event'}` : `Create ${isPages ? 'Page' : 'Event'}`}
              </h3>
              <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-[#94A3B8] font-medium mt-0.5 line-clamp-1">
                Save your {isPages ? 'page layout' : 'scheduled event'} details directly to Firestore
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1E293B] transition-colors cursor-pointer shrink-0 min-w-[38px] min-h-[38px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-3.5 sm:space-y-4 flex-1">
          {/* Creator & Account Identity Card */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200 dark:border-[#334155]">
            <div className="flex items-center gap-2.5 min-w-0">
              {currentUserProfile?.photoURL ? (
                <img
                  src={currentUserProfile.photoURL}
                  alt="Creator Avatar"
                  className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-[#334155] shadow-2xs shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {(creatorDisplayName || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate flex items-center gap-1.5">
                  <span className="truncate">{creatorDisplayName}</span>
                  <span className="px-1.5 py-0.2 rounded-md text-[10px] font-extrabold bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#2563EB] dark:text-[#60A5FA] border border-[#BFDBFE] dark:border-[#3B82F6]/30 shrink-0">
                    Admin
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
                  <AtSign size={11} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                  <span className="text-[#2563EB] dark:text-[#60A5FA] font-extrabold">
                    {effectiveCreatorUsername.replace(/^@/, '')}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600">&bull;</span>
                  <span className="text-[#64748B] dark:text-[#94A3B8] text-[10px]">Creator Account</span>
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[9px] uppercase font-black text-[#64748B] dark:text-[#94A3B8] tracking-wider block">Mode</span>
              <span className="text-[11px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">{isEditing ? 'Editing' : 'Creating'}</span>
            </div>
          </div>

          {/* Cover Photo / Profile Picture Upload & Selection */}
          <div className="space-y-2.5 p-3 sm:p-3.5 bg-slate-50/80 dark:bg-[#1E293B]/50 rounded-2xl border border-slate-200 dark:border-[#334155]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                  <ImageIcon size={14} className="text-[#64748B] dark:text-[#94A3B8]" />
                  <span>{isPages ? 'Profile Picture' : isProducts ? 'Product Photo' : 'Cover Photo'}</span>
                </label>
                <span className="text-[10px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  {isPages ? '1:1 or 400x400' : isProducts ? '1:1 Square' : '1200x600'}
                </span>
              </div>

              {/* Mode switch pills */}
              <div className="flex items-center gap-1 bg-white dark:bg-[#0F172A] p-1 rounded-xl border border-slate-200 dark:border-[#334155] w-full sm:w-auto overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setCoverUploadMode('upload')}
                  className={`flex-1 sm:flex-initial px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px] font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap min-h-[32px] ${
                    coverUploadMode === 'upload'
                      ? 'bg-[#2563EB] text-white shadow-2xs'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <UploadCloud size={12} className="shrink-0" />
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCoverUploadMode('url')}
                  className={`flex-1 sm:flex-initial px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px] font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap min-h-[32px] ${
                    coverUploadMode === 'url'
                      ? 'bg-[#2563EB] text-white shadow-2xs'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <Link2 size={12} className="shrink-0" />
                  <span>URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCoverUploadMode('presets')}
                  className={`flex-1 sm:flex-initial px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px] font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap min-h-[32px] ${
                    coverUploadMode === 'presets'
                      ? 'bg-[#2563EB] text-white shadow-2xs'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <Sparkles size={12} className="shrink-0" />
                  <span>Presets</span>
                </button>
              </div>
            </div>

            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileInputChange}
              className="hidden"
            />

            {/* Mode 1: Drag-and-Drop / File Upload Mode */}
            {coverUploadMode === 'upload' && (
              <div className="space-y-2">
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative rounded-2xl border-2 border-dashed transition-all overflow-hidden ${
                    isDragging
                      ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 ring-2 ring-[#2563EB]/20'
                      : 'border-slate-300 dark:border-[#334155] bg-white dark:bg-[#0F172A] hover:border-slate-400 dark:hover:border-[#475569]'
                  }`}
                >
                  {uploading ? (
                    <div className="h-64 flex flex-col items-center justify-center text-center p-4">
                      <Loader2 size={24} className="animate-spin text-zinc-800 mb-2" />
                      <p className="text-xs font-bold text-zinc-800">Processing & Optimizing Image...</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">Compressing file for fast cloud delivery</p>
                    </div>
                  ) : coverPhoto ? (
                    <div className="relative group">
                      <img
                        src={coverPhoto}
                        alt={isPages ? 'Profile Picture Preview' : isProducts ? 'Product Preview' : 'Cover Preview'}
                        className="w-full h-64 object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex flex-col justify-between p-3">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-black/60 text-white backdrop-blur-xs flex items-center gap-1">
                            <CheckCircle2 size={11} className="text-emerald-400" />
                            <span>{isPages ? 'Profile Picture Ready' : isProducts ? 'Product Photo Ready' : 'Cover Photo Ready'}</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white/90 hover:bg-white text-zinc-900 shadow-md transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Upload size={12} />
                              <span>Replace</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleResetCover}
                              className="p-1 text-white/80 hover:text-white bg-black/40 hover:bg-black/60 rounded-lg transition-colors cursor-pointer"
                              title="Reset photo"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="text-white text-[11px] font-medium truncate drop-shadow-sm">
                          {coverFileName || (isPages ? 'Profile Picture' : isProducts ? 'Product Image' : 'Cover Image')} &bull; {isPages || isProducts ? '1:1 Aspect Ratio' : '16:9 Aspect Ratio'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="h-64 flex flex-col items-center justify-center text-center p-4 cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-600 mb-2 border border-zinc-200">
                        <UploadCloud size={22} />
                      </div>
                      <p className="text-xs font-bold text-zinc-800">
                        Click to upload or drag & drop {isPages ? 'profile picture' : isProducts ? 'product photo' : 'cover photo'}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        Recommended {isPages || isProducts ? '1:1' : '16:9'} aspect ratio. PNG, JPG, WebP, GIF up to 10MB
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Mode 2: Direct Image URL */}
            {coverUploadMode === 'url' && (
              <div className="space-y-2 bg-white dark:bg-[#0F172A] p-3 rounded-xl border border-slate-200 dark:border-[#334155]">
                <label className="block text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                  Image Direct URL
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    className="px-3.5 py-2 text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl cursor-pointer shrink-0 shadow-2xs"
                  >
                    Apply URL
                  </button>
                </div>
                {coverPhoto && (
                  <div className="pt-2">
                    <p className="text-[10px] font-bold text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider mb-1">
                      Current Preview
                    </p>
                    <img
                      src={coverPhoto}
                      alt="Cover Preview"
                      className="w-full h-24 object-cover rounded-lg border border-slate-200 dark:border-[#334155]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Mode 3: Curated Presets */}
            {coverUploadMode === 'presets' && (
              <div className="space-y-2 bg-white dark:bg-[#0F172A] p-3 rounded-xl border border-slate-200 dark:border-[#334155]">
                <p className="text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                  Choose a high-resolution curated cover
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {coverPresets.map((preset) => {
                    const isSelected = coverPhoto === preset.url;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleSelectPreset(preset.url, preset.label)}
                        className={`relative rounded-xl overflow-hidden border text-left group transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#2563EB] ring-2 ring-[#2563EB]/30 shadow-xs'
                            : 'border-slate-200 dark:border-[#334155] hover:border-slate-400 dark:hover:border-[#475569]'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-16 object-cover"
                        />
                        <div className="p-1.5 bg-slate-50 dark:bg-[#1E293B] text-[10px] font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {preset.label}
                        </div>
                        {isSelected && (
                          <div className="absolute top-1 right-1 bg-[#2563EB] text-white p-0.5 rounded-full shadow-xs">
                            <Check size={10} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {isProducts ? 'Product Title' : (isPages ? 'Page Title / Name' : 'Event Title')} <span className="text-rose-500">*</span>
              </label>
              {isTitleDuplicate ? (
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 animate-pulse">
                  <AlertCircle size={12} />
                  <span>Already Exists</span>
                </span>
              ) : trimmedTitle.length >= 2 ? (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>Available</span>
                </span>
              ) : null}
            </div>
            <input
              type="text"
              required
              placeholder={isProducts ? 'e.g. Wireless Noise Cancelling Headphones' : (isPages ? 'e.g. Primetime Studios Official' : 'e.g. Annual Creator Gala 2026')}
              value={title}
              onChange={(e) => {
                const val = e.target.value;
                setTitle(val);
                if (!isUsernameCustomized && !isEditing) {
                  const autoSlug = val
                    .toLowerCase()
                    .replace(/[^a-z0-9_]/g, '_')
                    .replace(/_+/g, '_')
                    .replace(/^_|_$/g, '')
                    .slice(0, 30);
                  setPageUsername(autoSlug);
                }
              }}
              className={`w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#1E293B] border rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 font-medium transition-colors ${
                isTitleDuplicate
                  ? 'border-rose-500 focus:ring-rose-500/30 bg-rose-50/20 dark:bg-rose-950/20'
                  : trimmedTitle.length >= 2
                  ? 'border-emerald-500 focus:ring-emerald-500/30'
                  : 'border-slate-300 dark:border-[#334155] focus:ring-[#2563EB]'
              }`}
            />
            {isTitleDuplicate && (
              <div className="flex items-start gap-2 p-2.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-medium">
                <AlertCircle size={14} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Name already exists:</span> Another item named &ldquo;{trimmedTitle}&rdquo; already exists in your workspace. Please choose a different name.
                </div>
              </div>
            )}
          </div>

          {/* Pricing for Shopping */}
          {isProducts && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Pricing (PHP) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#64748B] dark:text-[#94A3B8]">₱</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. 499.00"
                  value={pricing}
                  onChange={(e) => setPricing(e.target.value)}
                  className="w-full pl-8 pr-3.5 py-2.5 text-xs bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB] font-medium"
                />
              </div>
            </div>
          )}

          {/* Page Username / Handle */}
          {!isProducts && (
            <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <AtSign size={13} className="text-[#2563EB] dark:text-[#60A5FA]" />
                <span>{isPages ? 'Page Username / Handle' : 'Event Handle'}</span>
                <span className="text-rose-500">*</span>
              </label>
              {isUsernameDuplicate ? (
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 animate-pulse">
                  <AlertCircle size={12} />
                  <span>Already Taken</span>
                </span>
              ) : cleanUsername.length >= 2 ? (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>Available</span>
                </span>
              ) : (
                <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8] font-medium">Vanity link & mention handle</span>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8] font-bold text-xs select-none">
                @
              </span>
              <input
                type="text"
                required
                placeholder={isPages ? 'primetime_studios' : 'annual_gala_2026'}
                value={pageUsername}
                onChange={(e) => {
                  const cleaned = e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9_]/g, '')
                    .slice(0, 30);
                  setPageUsername(cleaned);
                  setIsUsernameCustomized(true);
                }}
                className={`w-full pl-8 pr-3.5 py-2.5 text-xs bg-white dark:bg-[#1E293B] border rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 font-medium placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] transition-colors ${
                  isUsernameDuplicate
                    ? 'border-rose-500 focus:ring-rose-500/30 bg-rose-50/20 dark:bg-rose-950/20'
                    : cleanUsername.length >= 2
                    ? 'border-emerald-500 focus:ring-emerald-500/30'
                    : 'border-slate-300 dark:border-[#334155] focus:ring-[#2563EB]'
                }`}
              />
            </div>
            {isUsernameDuplicate ? (
              <div className="flex items-start gap-2 p-2.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-medium">
                <AlertCircle size={14} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Username already taken:</span> Handle &ldquo;@{cleanUsername}&rdquo; is already in use by another {isPages ? 'page' : 'event'}. Please enter a unique username.
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8] px-1">
                <span>
                  Public handle: <strong className="text-[#2563EB] dark:text-[#60A5FA] font-bold">@{cleanUsername || 'username'}</strong>
                </span>
                <span className="text-[10px]">
                  {cleanUsername.length}/30 characters
                </span>
              </div>
            )}
          </div>
          )}

          {/* Visibility Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">Visibility</label>
            {isPages ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('Published')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    visibility === 'Published'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white dark:bg-[#1E293B] text-[#334155] dark:text-[#E2E8F0] border-slate-200 dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-[#334155]'
                  }`}
                >
                  <Globe size={14} />
                  <span>Publish Page</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('Unpublished')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    visibility === 'Unpublished'
                      ? 'bg-[#0F172A] dark:bg-[#2563EB] text-white border-[#0F172A] dark:border-[#2563EB] shadow-xs'
                      : 'bg-white dark:bg-[#1E293B] text-[#334155] dark:text-[#E2E8F0] border-slate-200 dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-[#334155]'
                  }`}
                >
                  <Lock size={14} />
                  <span>Unpublish Page</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('Public')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    visibility === 'Public'
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
                      : 'bg-white dark:bg-[#1E293B] text-[#334155] dark:text-[#E2E8F0] border-slate-200 dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-[#334155]'
                  }`}
                >
                  <Globe size={14} />
                  <span>Public Event</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('Private')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    visibility === 'Private'
                      ? 'bg-[#0F172A] dark:bg-[#2563EB] text-white border-[#0F172A] dark:border-[#2563EB] shadow-xs'
                      : 'bg-white dark:bg-[#1E293B] text-[#334155] dark:text-[#E2E8F0] border-slate-200 dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-[#334155]'
                  }`}
                >
                  <Lock size={14} />
                  <span>Private Event</span>
                </button>
              </div>
            )}
          </div>

          {/* Event Timings (if Events) */}
          {!isPages && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200 dark:border-[#334155] space-y-3">
              <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <Calendar size={14} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                <span>Event Schedule & Time Range</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB] min-h-[38px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">Start Time</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB] min-h-[38px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB] min-h-[38px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">End Time</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB] min-h-[38px]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">Description</label>
            <textarea
              rows={3}
              placeholder={
                isPages
                  ? 'Describe this page and its target community or show topic...'
                  : 'Describe this event, agenda, special guests, or schedule details...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] resize-none"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 text-xs font-semibold flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <AlertCircle size={15} className="shrink-0 text-rose-600 dark:text-rose-400" />
                <span className="leading-tight">{error}</span>
              </div>
              {(error.toLowerCase().includes('quota') || error.toLowerCase().includes('exceeded')) && onSelectTier && (
                <UpgradePlanButton
                  id="btn-pages-events-quota-upgrade"
                  onClick={() => {
                    onClose();
                    onSelectTier();
                  }}
                  size="sm"
                />
              )}
            </div>
          )}

          {/* Modal Actions */}
          <div className="pt-3 flex flex-col-reverse sm:flex-row items-center gap-2.5 sm:gap-3 shrink-0 border-t border-slate-200 dark:border-[#1E293B]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="w-full sm:w-auto sm:flex-1 py-2.5 px-4 text-xs font-bold text-[#334155] dark:text-[#E2E8F0] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] rounded-xl transition-colors cursor-pointer min-h-[40px] flex items-center justify-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || isTitleDuplicate || isUsernameDuplicate}
              className={`w-full sm:w-auto sm:flex-2 py-2.5 px-4 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-xs min-h-[40px] ${
                isTitleDuplicate || isUsernameDuplicate
                  ? 'bg-slate-200 dark:bg-[#1E293B] text-slate-400 dark:text-slate-500 border border-slate-300 dark:border-[#334155] cursor-not-allowed'
                  : 'text-white bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] cursor-pointer'
              }`}
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Saving to Firestore...</span>
                </>
              ) : isTitleDuplicate ? (
                <>
                  <AlertCircle size={15} className="text-rose-500" />
                  <span>{isPages ? 'Page Name' : 'Event Title'} Already Exists</span>
                </>
              ) : isUsernameDuplicate ? (
                <>
                  <AlertCircle size={15} className="text-rose-500" />
                  <span>Username Handle Already Taken</span>
                </>
              ) : (
                <>
                  <Check size={15} />
                  <span>Save {isPages ? 'Page' : 'Event'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// SUB-COMPONENT: VISIBILITY CHANGE MODAL
// -------------------------------------------------------------
interface VisibilityChangeModalProps {
  type: 'Pages' | 'Events' | 'Shopping' | 'Products';
  item: any;
  onClose: () => void;
  onSave: (newVisibility: string) => void;
}

function VisibilityChangeModal({
  type,
  item,
  onClose,
  onSave
}: VisibilityChangeModalProps) {
  const isPages = type === 'Pages';
  const [selectedVisibility, setSelectedVisibility] = useState<string>(
    item.visibility || (isPages ? 'Published' : 'Public')
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl sm:rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 dark:border-[#1E293B] overflow-hidden p-4 sm:p-6 space-y-4 my-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/30 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Globe size={16} />
            </div>
            <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] truncate">
              Change {isPages ? 'Page' : 'Event'} Visibility
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1E293B] cursor-pointer shrink-0 min-w-[36px] min-h-[36px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-medium">
          Select visibility status for <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">&ldquo;{item.title}&rdquo;</span>:
        </p>

        {isPages ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setSelectedVisibility('Published')}
              className={`w-full p-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                selectedVisibility === 'Published'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                  : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#334155]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Globe size={16} className="text-emerald-600 dark:text-emerald-400" />
                <div className="text-left">
                  <div className="font-black">Publish Page</div>
                  <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8] font-normal">
                    Visible to everyone across the portal
                  </div>
                </div>
              </div>
              {selectedVisibility === 'Published' && <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={() => setSelectedVisibility('Unpublished')}
              className={`w-full p-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                selectedVisibility === 'Unpublished'
                  ? 'bg-[#0F172A] dark:bg-[#2563EB] text-white border-[#0F172A] dark:border-[#2563EB] ring-2 ring-[#2563EB]/20'
                  : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#334155]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Lock size={16} className={selectedVisibility === 'Unpublished' ? 'text-slate-200' : 'text-[#64748B] dark:text-[#94A3B8]'} />
                <div className="text-left">
                  <div className="font-black">Unpublish Page</div>
                  <div className={`text-[10px] font-normal ${selectedVisibility === 'Unpublished' ? 'text-slate-300' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
                    Private draft state only you can see
                  </div>
                </div>
              </div>
              {selectedVisibility === 'Unpublished' && <CheckCircle2 size={16} className="text-white" />}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setSelectedVisibility('Public')}
              className={`w-full p-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                selectedVisibility === 'Public'
                  ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-[#2563EB] text-[#1D4ED8] dark:text-[#93C5FD] ring-2 ring-[#2563EB]/20'
                  : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#334155]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Globe size={16} className="text-[#2563EB] dark:text-[#60A5FA]" />
                <div className="text-left">
                  <div className="font-black">Public Event</div>
                  <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8] font-normal">
                    Discoverable on community feeds & search
                  </div>
                </div>
              </div>
              {selectedVisibility === 'Public' && <CheckCircle2 size={16} className="text-[#2563EB] dark:text-[#60A5FA]" />}
            </button>

            <button
              type="button"
              onClick={() => setSelectedVisibility('Private')}
              className={`w-full p-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                selectedVisibility === 'Private'
                  ? 'bg-[#0F172A] dark:bg-[#2563EB] text-white border-[#0F172A] dark:border-[#2563EB] ring-2 ring-[#2563EB]/20'
                  : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#334155]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Lock size={16} className={selectedVisibility === 'Private' ? 'text-slate-200' : 'text-[#64748B] dark:text-[#94A3B8]'} />
                <div className="text-left">
                  <div className="font-black">Private Event</div>
                  <div className={`text-[10px] font-normal ${selectedVisibility === 'Private' ? 'text-slate-300' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
                    Direct invitation and creator-only access
                  </div>
                </div>
              </div>
              {selectedVisibility === 'Private' && <CheckCircle2 size={16} className="text-white" />}
            </button>
          </div>
        )}

        <div className="pt-2 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 text-xs font-bold text-[#334155] dark:text-[#E2E8F0] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(selectedVisibility)}
            className="flex-1 py-2 text-xs font-black text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors cursor-pointer shadow-2xs"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}





// -------------------------------------------------------------
// SUB-COMPONENT: DELETED ITEMS MODAL (SCHEDULED DELETION IN 100 DAYS)
// -------------------------------------------------------------
interface DeletedItemsModalProps {
  type: 'Pages' | 'Events' | 'Shopping' | 'Products';
  items: any[];
  onClose: () => void;
  onRestore: (item: any, silent?: boolean) => Promise<void> | void;
  onPermanentDelete: (item: any, silent?: boolean) => Promise<void> | void;
}

function DeletedItemsModal({
  type,
  items,
  onClose,
  onRestore,
  onPermanentDelete
}: DeletedItemsModalProps) {
  const isPages = type === 'Pages';
  const isEvents = type === 'Events';
  const singularLabel = isPages ? 'Page' : isEvents ? 'Event' : 'Product';
  const pluralLabel = isPages ? 'Pages' : isEvents ? 'Events' : 'Products';
  const pluralLower = pluralLabel.toLowerCase();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [itemToDeleteConfirm, setItemToDeleteConfirm] = useState<any | null>(null);
  const [bulkDeleteConfirmMode, setBulkDeleteConfirmMode] = useState<'selected' | 'all' | null>(null);
  const [isDeletingFromFirestore, setIsDeletingFromFirestore] = useState(false);
  const [isBulkRestoring, setIsBulkRestoring] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const isBusy = isDeletingFromFirestore || isBulkRestoring || processingId !== null;

  useEffect(() => {
    const validIds = new Set(items.map((it) => it.id));
    setSelectedIds((prev) => {
      const next = new Set<string>();
      prev.forEach((id) => {
        if (validIds.has(id)) next.add(id);
      });
      return next.size === prev.size ? prev : next;
    });
  }, [items]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || isBusy) return;
      if (itemToDeleteConfirm) {
        setItemToDeleteConfirm(null);
        return;
      }
      if (bulkDeleteConfirmMode) {
        setBulkDeleteConfirmMode(null);
        return;
      }
      onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isBusy, itemToDeleteConfirm, bulkDeleteConfirmMode, onClose]);

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const aMs = parseDate(a?.deletedAt)?.getTime() ?? 0;
      const bMs = parseDate(b?.deletedAt)?.getTime() ?? 0;
      return bMs - aMs;
    });
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedItems;
    return sortedItems.filter((it) => {
      const tagsStr = Array.isArray(it.tags) ? it.tags.join(' ').toLowerCase() : '';
      const ownerStr = [
        it.creatorDisplayName,
        it.ownerName,
        it.owner,
        it.organizer,
        it.creatorUsername,
        it.username,
        it.pageUsername
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      const locStr = [it.eventLocation, it.location, it.pageLocation]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return (
        String(it.title || '').toLowerCase().includes(q) ||
        String(it.description || '').toLowerCase().includes(q) ||
        String(it.category || '').toLowerCase().includes(q) ||
        tagsStr.includes(q) ||
        ownerStr.includes(q) ||
        locStr.includes(q)
      );
    });
  }, [sortedItems, searchQuery]);

  const selectedCount = useMemo(() => {
    const validIds = new Set(items.map((it) => it.id));
    let count = 0;
    selectedIds.forEach((id) => {
      if (validIds.has(id)) count += 1;
    });
    return count;
  }, [selectedIds, items]);

  const isAllFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((it) => selectedIds.has(it.id));

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    if (filteredItems.length === 0) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isAllFilteredSelected) {
        filteredItems.forEach((it) => next.delete(it.id));
      } else {
        filteredItems.forEach((it) => next.add(it.id));
      }
      return next;
    });
  };

  const handleRestoreClick = async (item: any) => {
    if (isBusy) return;
    setProcessingId(item.id);
    try {
      await onRestore(item, false);
      setStatusMessage(`"${item.title || singularLabel}" restored successfully.`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestoreSelected = async () => {
    const targets = items.filter((it) => selectedIds.has(it.id));
    if (targets.length === 0 || isBusy) return;
    setIsBulkRestoring(true);
    try {
      for (const item of targets) {
        await onRestore(item, true);
      }
      setSelectedIds(new Set());
      setStatusMessage(
        `${targets.length} ${targets.length === 1 ? singularLabel.toLowerCase() : pluralLower} restored successfully.`
      );
    } finally {
      setIsBulkRestoring(false);
    }
  };

  const executeDeletePermanent = async (item: any) => {
    if (!item) return;
    setIsDeletingFromFirestore(true);
    try {
      await onPermanentDelete(item, false);
      setStatusMessage(`"${item.title || singularLabel}" permanently deleted.`);
      setItemToDeleteConfirm(null);
    } finally {
      setIsDeletingFromFirestore(false);
    }
  };

  const bulkTargetItems = useMemo(() => {
    if (bulkDeleteConfirmMode === 'selected') {
      return items.filter((it) => selectedIds.has(it.id));
    }
    if (bulkDeleteConfirmMode === 'all') {
      return items;
    }
    return [];
  }, [bulkDeleteConfirmMode, items, selectedIds]);

  const executeBulkDeletePermanent = async () => {
    if (bulkTargetItems.length === 0) return;
    setIsDeletingFromFirestore(true);
    try {
      for (const item of bulkTargetItems) {
        await onPermanentDelete(item, true);
      }
      const deletedCount = bulkTargetItems.length;
      setSelectedIds(new Set());
      setStatusMessage(
        `${deletedCount} ${deletedCount === 1 ? singularLabel.toLowerCase() : pluralLower} permanently deleted.`
      );
      setBulkDeleteConfirmMode(null);
    } finally {
      setIsDeletingFromFirestore(false);
    }
  };

  return (
    <div
      id="deleted-pages-events-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy && !itemToDeleteConfirm && !bulkDeleteConfirmMode) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in duration-150"
    >
      <div
        id="deleted-pages-events-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deleted-pages-events-modal-title"
        className="w-full max-w-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl shadow-2xl p-4 sm:p-6 relative my-auto max-h-[92vh] sm:max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-3.5 border-b border-slate-200 dark:border-[#1E293B] shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center shrink-0">
              <Trash2 size={17} />
            </div>
            <div className="min-w-0">
              <h3
                id="deleted-pages-events-modal-title"
                className="text-base sm:text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] leading-tight"
              >
                Deleted {pluralLabel}
              </h3>
              <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-[#94A3B8] font-medium mt-0.5 tabular-nums">
                {items.length} {items.length === 1 ? singularLabel.toLowerCase() : pluralLower} in trash &bull; Scheduled deletion after 100 days
              </p>
            </div>
          </div>
          <button
            type="button"
            id="close-deleted-modal-btn"
            onClick={() => !isBusy && onClose()}
            disabled={isBusy}
            className="w-9 h-9 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E293B] rounded-xl transition-colors cursor-pointer flex items-center justify-center shrink-0 disabled:opacity-45"
            aria-label={`Close Deleted ${pluralLabel}`}
            title="Close"
          >
            <X size={19} />
          </button>
        </div>

        {/* Search + Select All Controls */}
        {items.length > 0 && (
          <div className="pt-3.5 pb-2.5 space-y-2.5 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8] pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search deleted ${pluralLower}...`}
                  aria-label={`Search deleted ${pluralLower}`}
                  className="w-full h-9 pl-9 pr-8 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#60A5FA] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear deleted search"
                    title="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200 dark:hover:bg-[#334155] cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleSelectAllFiltered}
                  disabled={filteredItems.length === 0 || isBusy}
                  className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                    isAllFilteredSelected
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-slate-50 dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-slate-200 dark:border-[#334155] hover:bg-slate-100 dark:hover:bg-[#334155]'
                  }`}
                >
                  {isAllFilteredSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                  <span>{isAllFilteredSelected ? 'All Selected' : 'Select All'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBulkDeleteConfirmMode('all')}
                  disabled={items.length === 0 || isBusy}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
                >
                  <Trash2 size={13} />
                  <span>Empty Trash</span>
                </button>
              </div>
            </div>

            {/* Bulk Selection Action Strip */}
            <AnimatePresence>
              {selectedCount > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="px-3 py-2 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#BFDBFE] dark:border-[#3B82F6]/40 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] tabular-nums">
                    {selectedCount} selected
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleRestoreSelected}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isBulkRestoring ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <RotateCcw size={13} />
                      )}
                      <span>Restore Selected</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkDeleteConfirmMode('selected')}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      <span>Permanently Delete Selected</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set())}
                      disabled={isBusy}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Retention Notice Banner */}
        <div className="my-2 px-3.5 py-2.5 bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/25 rounded-xl flex items-center gap-2.5 text-amber-900 dark:text-amber-200 shrink-0 text-xs">
          <Clock size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="leading-snug">
            Deleted {pluralLower} are kept for 100 days before automatic purge. Restore items or permanently delete them below.
          </p>
        </div>

        {/* Status Feedback */}
        {statusMessage && (
          <div className="mb-2 px-3.5 py-2 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">{statusMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage('')}
              className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white p-1 cursor-pointer shrink-0"
              aria-label="Dismiss notice"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto py-2 space-y-2.5 min-h-[180px] pr-0.5">
          {items.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8] mb-3 border border-slate-200 dark:border-[#334155]">
                <Trash2 size={22} />
              </div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                No deleted {pluralLower}
              </h4>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-sm mx-auto leading-relaxed">
                Deleted {pluralLower} will appear here so you can restore or permanently remove them.
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8] mb-3 border border-slate-200 dark:border-[#334155]">
                <Search size={20} />
              </div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                No matching deleted {pluralLower}
              </h4>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-sm mx-auto mb-3">
                No deleted {pluralLower} matched &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200 dark:border-[#334155] cursor-pointer"
              >
                <X size={13} />
                <span>Clear Search</span>
              </button>
            </div>
          ) : (
            filteredItems.map((item) => {
              const daysRemaining = calculateDaysRemaining(item.deletedAt, 100);
              const isProcessing = processingId === item.id;
              const isSelected = selectedIds.has(item.id);
              const ownerLabel =
                item.creatorDisplayName ||
                item.ownerName ||
                (item.creatorUsername ? `@${String(item.creatorUsername).replace(/^@/, '')}` : '');
              const createdLabel = getCompactDateTime(item.createdAt) || 'Unknown';
              const deletedLabel = getCompactDateTime(item.deletedAt) || 'Recently';
              const eventLoc = item.eventLocation || item.location || '';

              return (
                <div
                  key={item.id}
                  className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-3.5 transition-colors ${
                    isSelected
                      ? 'bg-[#EFF6FF]/70 dark:bg-[#1E3A8A]/25 border-[#93C5FD] dark:border-[#3B82F6]/60'
                      : 'bg-slate-50/80 dark:bg-[#1E293B]/60 border-slate-200 dark:border-[#334155] hover:border-slate-300 dark:hover:border-[#475569]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {/* Selection Checkbox */}
                    <button
                      type="button"
                      onClick={() => toggleSelectItem(item.id)}
                      disabled={isBusy}
                      aria-label={`Select ${item.title || singularLabel}`}
                      className={`mt-1 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-white dark:bg-[#0F172A] border-slate-300 dark:border-[#475569] text-transparent hover:border-[#2563EB]'
                      }`}
                    >
                      <Check size={12} className="stroke-[3]" />
                    </button>

                    {/* Thumbnail */}
                    {item.coverPhoto ? (
                      <img
                        src={item.coverPhoto}
                        alt={item.title || singularLabel}
                        className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-[#334155] shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-slate-200 dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8] shrink-0">
                        {isPages ? <Layers size={20} /> : <Calendar size={20} />}
                      </div>
                    )}

                    {/* Details */}
                    <div className="min-w-0 space-y-1 flex-1">
                      <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        <HighlightText text={item.title || 'Untitled'} query={searchQuery} />
                      </h4>

                      <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                        {isPages && ownerLabel && (
                          <span className="inline-flex items-center gap-1 font-medium">
                            <User size={11} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                            <span>Owner: {ownerLabel}</span>
                          </span>
                        )}
                        {!isPages && item.startDate && (
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Calendar size={11} className="text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
                            <span>
                              Event: {item.startDate}
                              {item.startTime ? ` (${item.startTime})` : ''}
                            </span>
                          </span>
                        )}
                        {!isPages && eventLoc && (
                          <span className="inline-flex items-center gap-1 font-medium truncate max-w-[220px]">
                            <MapPin size={11} className="text-rose-500 shrink-0" />
                            <span className="truncate">{eventLoc}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap pt-0.5 text-[10px]">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30">
                          <Clock size={10} />
                          <span>{daysRemaining}d left</span>
                        </span>
                        <span className="text-[#64748B] dark:text-[#94A3B8]">
                          Created: {createdLabel}
                        </span>
                        <span className="text-[#64748B] dark:text-[#94A3B8]">
                          &bull; Deleted: {deletedLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Per-item Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <button
                      type="button"
                      onClick={() => handleRestoreClick(item)}
                      disabled={isBusy}
                      className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] hover:bg-slate-100 dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                    >
                      {isProcessing ? (
                        <Loader2 size={13} className="animate-spin text-[#2563EB]" />
                      ) : (
                        <RotateCcw size={13} className="text-emerald-600 dark:text-emerald-400" />
                      )}
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemToDeleteConfirm(item)}
                      disabled={isBusy}
                      className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      <span>Permanently Delete</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3.5 mt-2 border-t border-slate-200 dark:border-[#1E293B] flex items-center justify-between shrink-0">
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-medium">
            Permanent deletes are irreversible
          </div>
          <button
            type="button"
            onClick={() => !isBusy && onClose()}
            disabled={isBusy}
            className="px-4 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] border border-slate-200 dark:border-[#334155] rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Single Item Permanent Delete Confirmation Modal */}
        {itemToDeleteConfirm && (
          <div
            id="single-delete-confirm-popup"
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          >
            <div className="w-full max-w-md bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl shadow-2xl p-6 relative flex flex-col gap-4 animate-in zoom-in-95 duration-150">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300">
                    Permanent Deletion
                  </span>
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug mt-1">
                    Permanently Delete {singularLabel}?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => !isDeletingFromFirestore && setItemToDeleteConfirm(null)}
                  disabled={isDeletingFromFirestore}
                  className="p-1.5 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E293B] rounded-xl transition-colors cursor-pointer"
                  aria-label="Close confirmation"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3.5 bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 rounded-xl text-xs text-rose-900 dark:text-rose-200 space-y-1">
                <p className="font-bold">
                  &ldquo;{itemToDeleteConfirm.title || singularLabel}&rdquo;
                </p>
                <p className="text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed">
                  This {singularLabel.toLowerCase()} will be permanently deleted and cannot be recovered.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setItemToDeleteConfirm(null)}
                  disabled={isDeletingFromFirestore}
                  className="px-4 py-2 text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => executeDeletePermanent(itemToDeleteConfirm)}
                  disabled={isDeletingFromFirestore}
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl transition-all shadow-xs cursor-pointer flex items-center justify-center gap-2"
                >
                  {isDeletingFromFirestore ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} />
                      <span>Permanently Delete</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Delete Selected / Empty Trash Confirmation Modal */}
        {bulkDeleteConfirmMode && (
          <div
            id="bulk-delete-confirm-popup"
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          >
            <div className="w-full max-w-md bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl shadow-2xl p-6 relative flex flex-col gap-4 animate-in zoom-in-95 duration-150">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300">
                    {bulkDeleteConfirmMode === 'selected' ? 'Delete Selected' : 'Empty Trash'}
                  </span>
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug mt-1">
                    Permanently delete {bulkTargetItems.length}{' '}
                    {bulkTargetItems.length === 1 ? singularLabel.toLowerCase() : pluralLower}?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => !isDeletingFromFirestore && setBulkDeleteConfirmMode(null)}
                  disabled={isDeletingFromFirestore}
                  className="p-1.5 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E293B] rounded-xl transition-colors cursor-pointer"
                  aria-label="Close confirmation"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3.5 bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 rounded-xl text-xs text-rose-900 dark:text-rose-200 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>Permanent bulk deletion</span>
                </p>
                <p className="text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed">
                  {bulkTargetItems.length === 1 ? 'This' : `All ${bulkTargetItems.length}`}{' '}
                  {bulkTargetItems.length === 1 ? singularLabel.toLowerCase() : pluralLower} will be permanently erased and cannot be recovered.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setBulkDeleteConfirmMode(null)}
                  disabled={isDeletingFromFirestore}
                  className="px-4 py-2 text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeBulkDeletePermanent}
                  disabled={isDeletingFromFirestore}
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl transition-all shadow-xs cursor-pointer flex items-center justify-center gap-2"
                >
                  {isDeletingFromFirestore ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} />
                      <span>
                        {bulkDeleteConfirmMode === 'selected' ? 'Permanently Delete Selected' : 'Empty Trash'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
