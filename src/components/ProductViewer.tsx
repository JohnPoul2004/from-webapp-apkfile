import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Package,
  ShoppingCart,
  Tag,
  Globe,
  Calendar,
  Clock,
  Layers,
  FileText,
  Sparkles,
  Pencil,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, doc, getDoc, getDocs, onSnapshot, query, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { SubTab, UserProfile } from '../types';
import { parseDate } from '../utils/dateHelper';
import { getLocalItems } from '../utils/firestoreHelper';
import { getUserCollaborationRole } from '../utils/collaborationHelper';
import { getPublishedAndEditedDateTime } from '../utils/dateHelper';
import CommentsSection, { getCollectionNameFromTab } from './CommentsSection';
import ContentTagsSection from './ContentTagsSection';

interface ProductViewerProps {
  item: any;
  subTab: SubTab;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  relatedFallbackItems?: any[];
  onSelectProduct: (productItem: any) => void;
  onAddToCart?: (productItem: any, quantity: number) => void;
  onCheckout?: (productItem: any, quantity: number) => void;
  onEdit?: (productItem: any) => void;
  onDelete?: (productItem: any) => void;
  onSelectTag?: (tag: string) => void;
  onNavigateToTagsPage?: (tag?: string) => void;
}

const isSafeMediaUrl = (url: string): boolean => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const resolveProductCover = (product: any): string => {
  if (!product) return '';
  const candidates = [
    product.photoUrl,
    product.coverPhoto,
    product.photo,
    product.imageUrl,
    product.image,
    product.thumbnail,
    product.thumbnailUrl,
    Array.isArray(product.photos) ? product.photos[0] : '',
    Array.isArray(product.otherPhoto)
      ? typeof product.otherPhoto[0] === 'object'
        ? product.otherPhoto[0]?.photo
        : product.otherPhoto[0]
      : ''
  ];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim()) {
      return cand.trim();
    }
  }
  return '';
};

export default function ProductViewer({
  item,
  subTab,
  currentUser,
  currentUserProfile,
  relatedFallbackItems = [],
  onSelectProduct,
  onAddToCart,
  onCheckout,
  onEdit,
  onDelete,
  onSelectTag,
  onNavigateToTagsPage
}: ProductViewerProps) {
  const containerTopRef = useRef<HTMLDivElement | null>(null);
  const [liveItem, setLiveItem] = useState<any>(item);

  // Photos Gallery state
  const photosList = useMemo(() => {
    const list: string[] = [];
    const main = resolveProductCover(liveItem);
    if (main && isSafeMediaUrl(main)) {
      list.push(main);
    }
    if (Array.isArray(liveItem?.otherPhoto)) {
      liveItem.otherPhoto.forEach((p: any) => {
        const url = typeof p === 'object' && p !== null ? p.photo : p;
        if (typeof url === 'string' && url.trim() && isSafeMediaUrl(url) && !list.includes(url.trim())) {
          list.push(url.trim());
        }
      });
    }
    if (Array.isArray(liveItem?.photos)) {
      liveItem.photos.forEach((p: any) => {
        const url = typeof p === 'string' ? p : p?.photo;
        if (typeof url === 'string' && url.trim() && isSafeMediaUrl(url) && !list.includes(url.trim())) {
          list.push(url.trim());
        }
      });
    }
    return list.length > 0 ? list : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60'];
  }, [liveItem]);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  // Quantity selector
  const [quantity, setQuantity] = useState(1);
  const [addedCartToast, setAddedCartToast] = useState(false);



  // Related products
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);
  const [showAllRelated, setShowAllRelated] = useState(false);

  const activeUid = currentUser?.uid || auth.currentUser?.uid;
  const activeEmail = currentUser?.email || auth.currentUser?.email;
  const ownerUid =
    liveItem?._ownerUid ||
    liveItem?.ownerUid ||
    liveItem?.userId ||
    liveItem?.ownerId ||
    activeUid ||
    '';

  const collabRole = getUserCollaborationRole(liveItem || item, activeEmail, activeUid) || 'Owner';
  const canEdit = collabRole === 'Owner' || collabRole === 'Editor';
  const canDelete = collabRole === 'Owner';

  // Reset when switching product
  useEffect(() => {
    setLiveItem(item);
    setActivePhotoIndex(0);
    setImageStatus('loading');
    setQuantity(1);
    setAddedCartToast(false);
  }, [item?.id]);

  // Real-time Firestore sync
  useEffect(() => {
    if (!item?.id || !ownerUid || item?.isLocalOnly) return;
    const colName = getCollectionNameFromTab(subTab || 'Products');
    const unsub = onSnapshot(
      doc(db, 'users', ownerUid, colName, item.id),
      (snap) => {
        if (snap.exists()) {
          setLiveItem({ id: snap.id, ...snap.data() });
        }
      },
      () => {}
    );
    return () => unsub();
  }, [item?.id, ownerUid, subTab, item?.isLocalOnly]);

  // Fetch Related Products dynamically
  useEffect(() => {
    let mounted = true;
    const loadRelated = async () => {
      setLoadingRelated(true);
      const colName = getCollectionNameFromTab(subTab || 'Products');
      const mergedMap = new Map<string, any>();

      if (Array.isArray(relatedFallbackItems)) {
        relatedFallbackItems.forEach((entry) => {
          if (entry?.id && entry.id !== item?.id) {
            mergedMap.set(entry.id, entry);
          }
        });
      }

      if (ownerUid) {
        const local = getLocalItems(ownerUid, colName);
        local.forEach((entry) => {
          if (entry?.id && entry.id !== item?.id) {
            mergedMap.set(entry.id, entry);
          }
        });

        try {
          const q = query(collection(db, 'users', ownerUid, colName));
          const snap = await getDocs(q);
          snap.docs.forEach((d) => {
            if (d.id !== item?.id) {
              mergedMap.set(d.id, { id: d.id, ...d.data() });
            }
          });
        } catch {
          // Fallback & local items remain available
        }
      }

      const list = Array.from(mergedMap.values()).sort((a, b) => {
        const aMs = parseDate(a?.publishedAt || a?.createdAt)?.getTime() ?? 0;
        const bMs = parseDate(b?.publishedAt || b?.createdAt)?.getTime() ?? 0;
        return bMs - aMs;
      });

      if (mounted) {
        setRelatedProducts(list);
        setLoadingRelated(false);
      }
    };

    loadRelated();
    return () => {
      mounted = false;
    };
  }, [item?.id, ownerUid, subTab, relatedFallbackItems]);

  const formattedPrice = useMemo(() => {
    const raw = String(liveItem?.pricing || liveItem?.price || '').trim();
    if (!raw) return '₱0.00';
    if (raw.startsWith('$') || raw.startsWith('₱') || raw.startsWith('€') || raw.startsWith('£')) {
      return raw;
    }
    const num = parseFloat(raw);
    if (!Number.isFinite(num)) return raw;
    return `₱${num.toLocaleString('en-US', { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
  }, [liveItem?.pricing, liveItem?.price]);

  const formattedOriginalPrice = useMemo(() => {
    const raw = String(liveItem?.originalPrice || '').trim();
    if (!raw) return null;
    if (raw.startsWith('$') || raw.startsWith('₱') || raw.startsWith('€') || raw.startsWith('£')) {
      return raw;
    }
    const num = parseFloat(raw);
    if (!Number.isFinite(num)) return null;
    return `₱${num.toLocaleString('en-US', { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
  }, [liveItem?.originalPrice]);

  const discountPercentage = useMemo(() => {
    if (liveItem?.discount) return String(liveItem.discount);
    const currNum = parseFloat(String(liveItem?.pricing || liveItem?.price || '').replace(/[^0-9.]/g, ''));
    const origNum = parseFloat(String(liveItem?.originalPrice || '').replace(/[^0-9.]/g, ''));
    if (Number.isFinite(currNum) && Number.isFinite(origNum) && origNum > currNum && origNum > 0) {
      const pct = Math.round(((origNum - currNum) / origNum) * 100);
      return `${pct}% OFF`;
    }
    return null;
  }, [liveItem?.discount, liveItem?.pricing, liveItem?.price, liveItem?.originalPrice]);

  const stockStatus = liveItem?.stockStatus || 'In Stock';
  const descriptionText = liveItem?.description || liveItem?.document || '';

  const { publishedText, editedText } = useMemo(
    () => getPublishedAndEditedDateTime(liveItem),
    [liveItem]
  );

  const visibleRelatedProducts = showAllRelated ? relatedProducts : relatedProducts.slice(0, 6);

  return (
    <section
      ref={containerTopRef}
      aria-label="View Product Page"
      className="w-full max-w-5xl mx-auto pb-16 space-y-8"
    >
      <motion.div
        key={liveItem?.id || 'product-viewer'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-8"
      >
        {/* Main Grid: Left Photo + Gallery | Right Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start bg-white dark:bg-[#111827] rounded-3xl border border-[#E5E7EB] dark:border-[#1E293B] p-6 sm:p-8 shadow-sm">
          {/* 1. Product Photo Column */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] shadow-inner flex items-center justify-center">
              {imageStatus === 'loading' && (
                <div aria-hidden="true" className="absolute inset-0 bg-[#E5E7EB] dark:bg-[#1E293B] animate-pulse" />
              )}
              <img
                src={photosList[activePhotoIndex] || photosList[0]}
                alt={liveItem?.title || 'Product photo'}
                referrerPolicy="no-referrer"
                onLoad={() => setImageStatus('loaded')}
                onError={() => setImageStatus('error')}
                className={`w-full h-full object-contain transition-opacity duration-300 ${
                  imageStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                }`}
              />
              {stockStatus && (
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-600/90 text-white backdrop-blur-md shadow-md">
                  {stockStatus}
                </span>
              )}
              {liveItem?.tag && (
                <span className="absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold bg-black/70 text-white backdrop-blur-md flex items-center gap-1 shadow-md">
                  <Tag size={12} />
                  <span>{liveItem.tag}</span>
                </span>
              )}
            </div>

            {/* Thumbnail Gallery for Multiple Photos */}
            {photosList.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {photosList.map((photoUrl, idx) => (
                  <button
                    key={`thumb-${idx}`}
                    type="button"
                    onClick={() => {
                      setActivePhotoIndex(idx);
                      setImageStatus('loading');
                    }}
                    className={`relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                      activePhotoIndex === idx
                        ? 'border-[#2563EB] dark:border-[#3B82F6] shadow-md scale-105'
                        : 'border-[#E5E7EB] dark:border-[#1E293B] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={photoUrl}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. Product Title & 3. Pricing & 4. Description Column */}
          <div className="lg:col-span-6 space-y-6">
            {/* A. Product Title & B. Published/Edited Dates */}
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-black text-[#111827] dark:text-[#F8FAFC] leading-snug tracking-tight break-words text-left">
                {liveItem?.title || 'Untitled Product'}
              </h1>

              {(publishedText || editedText) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums font-medium">
                  {publishedText && (
                    <div className="flex items-center gap-1.5">
                      <Calendar size={13} className="text-[#94A3B8] shrink-0" />
                      <span>Published: {publishedText}</span>
                    </div>
                  )}
                  {editedText && (
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className="text-[#94A3B8] shrink-0" />
                      <span>Edited: {editedText}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Pricing */}
            <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] space-y-2">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-black text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                  {formattedPrice}
                </span>
                {formattedOriginalPrice && (
                  <span className="text-base font-semibold text-[#94A3B8] line-through tabular-nums">
                    {formattedOriginalPrice}
                  </span>
                )}
                {discountPercentage && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    {discountPercentage}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                <span>Availability: <strong className="text-[#111827] dark:text-[#F8FAFC]">{stockStatus}</strong></span>
              </div>
            </div>

            {/* 4. Product Description */}
            {descriptionText && (
              <div className="space-y-2 pt-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  Product Description
                </h3>
                <div className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line break-words">
                  {descriptionText}
                </div>
              </div>
            )}

            {/* Quantity Selector & Add to Cart / Checkout Actions */}
            <div className="pt-4 space-y-4 border-t border-[#E5E7EB] dark:border-[#1E293B]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#334155] dark:text-[#CBD5E1]">
                  Quantity
                </span>
                <div className="flex items-center gap-2 bg-[#F1F5F9] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-[#334155] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#1E293B] font-bold transition-colors cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-xs font-extrabold text-[#111827] dark:text-[#F8FAFC] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-[#334155] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#1E293B] font-bold transition-colors cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const prod = liveItem || item;
                    if (onAddToCart) {
                      onAddToCart(prod, quantity);
                    } else {
                      try {
                        const pid = prod.id || String(Date.now());
                        const raw = localStorage.getItem('dmm_user_cart');
                        const currentCart: any[] = raw ? JSON.parse(raw) : [];
                        const existingIdx = currentCart.findIndex((c) => c.productId === pid);
                        if (existingIdx > -1) {
                          currentCart[existingIdx].quantity += quantity;
                        } else {
                          currentCart.push({
                            id: pid,
                            productId: pid,
                            title: prod.title || 'Product',
                            photo: resolveProductCover(prod),
                            pricing: prod.pricing || prod.price || '0',
                            quantity: quantity
                          });
                        }
                        localStorage.setItem('dmm_user_cart', JSON.stringify(currentCart));
                        window.dispatchEvent(new Event('dmm-cart-updated'));
                      } catch {}
                    }
                    setAddedCartToast(true);
                    setTimeout(() => setAddedCartToast(false), 2500);
                  }}
                  className="py-3 px-4 rounded-xl bg-white dark:bg-[#1E293B] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] text-[#111827] dark:text-[#F8FAFC] border border-[#E5E7EB] dark:border-[#334155] text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <ShoppingCart size={16} className="text-[#2563EB] dark:text-[#60A5FA]" />
                  <span>{addedCartToast ? 'Added to Cart!' : 'Add to Cart'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onCheckout?.(liveItem || item, quantity)}
                  className="py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Package size={16} />
                  <span>Checkout Now</span>
                </button>
              </div>
            </div>

            {/* View Contents Tags Section */}
            <ContentTagsSection
              tags={(liveItem || item)?.tags}
              currentItemId={(liveItem || item)?.id}
              userId={currentUser?.uid}
              fallbackItems={relatedFallbackItems}
              onSelectTag={onSelectTag}
              onNavigateToTagsPage={onNavigateToTagsPage}
              onSelectRelatedItem={(rel) => {
                if (rel.colName === getCollectionNameFromTab(subTab)) {
                  onSelectProduct(rel.rawItem);
                } else {
                  onNavigateToTagsPage?.();
                }
              }}
            />
          </div>
        </div>

        {/* 5. Related Products Section */}
        {relatedProducts.length > 0 && (
          <section aria-label="Related Products" className="space-y-4 pt-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB] dark:border-[#1E293B]">
              <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                Related Products
              </h2>
              {relatedProducts.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllRelated((prev) => !prev)}
                  className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  {showAllRelated ? 'Show Less' : `See All (${relatedProducts.length})`}
                </button>
              )}
            </div>

            {loadingRelated ? (
              <div className="py-8 flex items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8] gap-2">
                <Loader2 size={16} className="animate-spin text-[#3B82F6]" />
                <span>Loading related products...</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {visibleRelatedProducts.map((rel) => {
                  const relPhoto = resolveProductCover(rel);
                  const relPrice = String(rel.pricing || rel.price || '0');
                  const formattedRelPrice = relPrice.startsWith('₱') || relPrice.startsWith('$') ? relPrice : `₱${relPrice}`;
                  return (
                    <button
                      key={rel.id || Math.random()}
                      type="button"
                      onClick={() => {
                        onSelectProduct(rel);
                        containerTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl overflow-hidden shadow-2xs hover:shadow-md transition-all text-left flex flex-col group cursor-pointer"
                    >
                      <div className="relative aspect-square w-full bg-[#F1F5F9] dark:bg-[#0B1120] overflow-hidden">
                        <img
                          src={relPhoto || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60'}
                          alt={rel.title || 'Related product'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                        <h4 className="text-xs font-bold text-[#111827] dark:text-[#F8FAFC] line-clamp-1">
                          {rel.title || 'Untitled'}
                        </h4>
                        <p className="text-xs font-extrabold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                          {formattedRelPrice}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 6. Comments Section */}
        <section aria-label="Comments" className="pt-4">
          <CommentsSection
            item={liveItem || item}
            subTab={subTab || 'Products'}
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            enableSort={true}
            useMoreMenu={true}
            showSendIcon={true}
          />
        </section>
      </motion.div>
    </section>
  );
}
