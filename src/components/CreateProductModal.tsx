import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import {
  X,
  Package,
  FileText,
  Tag,
  DollarSign,
  Image as ImageIcon,
  Globe,
  Calendar,
  Loader2,
  Check,
  Pencil,
  Sparkles,
  Smartphone,
  Laptop,
  Tablet,
  Cpu
} from 'lucide-react';
import { detectDeviceCategory, getSpecsTemplate, ProductSpecsList } from './ProductSpecsList';

export interface ProductItemData {
  id: string;
  photoUrl: string;
  title: string;
  description: string;
  pricing: string;
  tag: string;
  pageId?: string;
  eventId?: string;
  createdAt?: any;
}

interface CreateProductModalProps {
  uid: string;
  productToEdit?: ProductItemData | null;
  onClose: () => void;
}

export const CreateProductModal: React.FC<CreateProductModalProps> = ({
  uid,
  productToEdit,
  onClose
}) => {
  const isEditing = Boolean(productToEdit);

  const [title, setTitle] = useState(productToEdit?.title || '');
  const [photoUrl, setPhotoUrl] = useState(productToEdit?.photoUrl || '');
  const [tag, setTag] = useState(productToEdit?.tag || '');
  const [description, setDescription] = useState(productToEdit?.description || '');
  const [pricing, setPricing] = useState(productToEdit?.pricing || '');
  const [pageId, setPageId] = useState(productToEdit?.pageId || '');
  const [eventId, setEventId] = useState(productToEdit?.eventId || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Handle ESC key to dismiss modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a product title.');
      return;
    }
    if (!pricing.trim()) {
      setError('Please specify product pricing in PHP.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      if (isEditing && productToEdit) {
        // Update existing product with Firestore
        const productRef = doc(db, `users/${uid}/products`, productToEdit.id);
        await updateDoc(productRef, {
          title: title.trim(),
          photoUrl: photoUrl.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60',
          tag: productToEdit?.tag || '',
          description: description.trim(),
          pricing: pricing.trim(),
          pageId: pageId.trim(),
          eventId: eventId.trim(),
          updatedAt: serverTimestamp()
        });
      } else {
        // Create new product in Firestore
        await addDoc(collection(db, `users/${uid}/products`), {
          title: title.trim(),
          photoUrl: photoUrl.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60',
          tag: '',
          description: description.trim(),
          pricing: pricing.trim(),
          pageId: pageId.trim(),
          eventId: eventId.trim(),
          createdAt: serverTimestamp()
        });
      }
      onClose();
    } catch (err: any) {
      console.error('Error saving product in Firestore:', err);
      setError(err?.message || 'Failed to save product in Firestore. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div
        className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              {isEditing ? <Pencil size={18} /> : <Package size={18} />}
            </div>
            <div>
              <h2 id="product-modal-title" className="text-base sm:text-lg font-black text-zinc-900 dark:text-zinc-50 truncate">
                {isEditing ? 'Edit Product' : 'Create Product'}
              </h2>
              <p className="text-[11px] text-zinc-400">
                {isEditing
                  ? 'Update product details and description in Firestore'
                  : 'Add a new product to your creator merch store'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Close product modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
              Product Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition"
              placeholder="e.g., Premium Creator Hoodie"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Pricing (PHP) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
              Pricing (PHP) <span className="text-rose-500">*</span>
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-xs font-black text-zinc-400">₱</span>
              <input
                type="text"
                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition"
                placeholder="999.00"
                value={pricing}
                onChange={(e) => setPricing(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Device Detection Notice */}
          {(() => {
            const cat = detectDeviceCategory({ title, tag, description });
            if (!cat) return null;
            const catName = cat === 'mobile' ? 'Mobile / Phone' : cat === 'laptop' ? 'Laptop' : 'Tablet';
            return (
              <div className="p-3 bg-gradient-to-r from-indigo-500/10 via-amber-500/10 to-indigo-500/5 dark:from-indigo-950/40 dark:via-zinc-800 dark:to-zinc-800 border border-indigo-500/30 rounded-xl flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-indigo-500 text-white flex items-center justify-center shrink-0">
                    <Cpu size={13} />
                  </div>
                  <div>
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                      {catName} Detected
                    </span>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      Full Specs List (Processor, DMM Os, RAM, Storage, SIM, Network, Dimensions, Battery, Camera, Video, Display) enabled in View Products.
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-black text-[10px] shrink-0 border border-emerald-500/30">
                  Specs Active
                </span>
              </div>
            );
          })()}

          {/* 🌟 Prominent Description Section */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <FileText size={14} className="text-indigo-600 dark:text-indigo-400" />
                <span>Product Description</span>
              </label>
              <div className="flex items-center gap-2">
                {(() => {
                  const cat = detectDeviceCategory({ title, tag, description });
                  if (!cat) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        const tpl = getSpecsTemplate(cat);
                        setDescription((prev) => (prev ? `${prev.trim()}\n\n${tpl}` : tpl));
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold border border-indigo-200 dark:border-indigo-800 transition cursor-pointer"
                    >
                      <Sparkles size={11} />
                      <span>Insert Specs Template</span>
                    </button>
                  );
                })()}
                <span className="text-[10px] text-zinc-400 font-medium">
                  {description.length} chars
                </span>
              </div>
            </div>
            <textarea
              className="w-full p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm leading-relaxed focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition resize-y min-h-[110px] font-mono"
              placeholder="Describe product materials, specifications (e.g. Processor: ..., DMM Os: ..., RAM: ..., Storage: ...), features, and delivery details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
            />
            <p className="text-[11px] text-zinc-400 mt-1">
              Any technical specifications entered here will automatically update the Technical Specifications in the View Products full section.
            </p>

            {/* Live Specifications Preview if Device */}
            {(() => {
              const cat = detectDeviceCategory({ title, tag, description });
              if (!cat) return null;
              return (
                <div className="mt-3">
                  <ProductSpecsList
                    product={{ title, tag, description }}
                    liveDescription={description}
                  />
                </div>
              );
            })()}
          </div>

          {/* Photo URL & Live Preview */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
              Photo URL (1:1 Aspect Ratio recommended)
            </label>
            <div className="relative flex items-center mb-2">
              <ImageIcon size={14} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
              <input
                type="url"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition"
                placeholder="https://images.unsplash.com/..."
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
              />
            </div>

            {/* Thumbnail Preview */}
            {photoUrl && (
              <div className="flex items-center gap-3 p-2.5 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-zinc-200 dark:bg-zinc-700 shrink-0">
                  <img
                    src={photoUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60';
                    }}
                  />
                </div>
                <div className="text-[11px] text-zinc-500 truncate flex-1">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300 block">Photo Attached</span>
                  <span className="truncate block">{photoUrl}</span>
                </div>
              </div>
            )}
          </div>

          {/* Page ID & Event ID Linkage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1">
                <Globe size={13} className="text-zinc-400" />
                <span>Linked Page ID</span>
              </label>
              <input
                type="text"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition"
                placeholder="Optional page identifier"
                value={pageId}
                onChange={(e) => setPageId(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1">
                <Calendar size={13} className="text-zinc-400" />
                <span>Linked Event ID</span>
              </label>
              <input
                type="text"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition"
                placeholder="Optional event identifier"
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
              />
            </div>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm font-bold transition cursor-pointer min-h-[40px] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs sm:text-sm font-black shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer min-h-[40px] disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>{isEditing ? 'Updating Firestore...' : 'Creating...'}</span>
              </>
            ) : (
              <>
                {isEditing ? <Check size={15} /> : <Package size={15} />}
                <span>{isEditing ? 'Update in Firestore' : 'Create Product'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

