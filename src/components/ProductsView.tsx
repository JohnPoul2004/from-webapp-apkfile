import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Plus,
  Trash2,
  Loader2,
  ShoppingCart,
  Eye,
  X,
  Tag,
  Calendar,
  FileText,
  CreditCard,
  CheckCircle2,
  Globe,
  Package,
  Pencil,
  Sparkles,
  Check
} from 'lucide-react';
import { CreateProductModal } from './CreateProductModal';
import { ProductSpecsList, detectDeviceCategory, getSpecsTemplate } from './ProductSpecsList';
import { getPublishedAndEditedDateTime } from '../utils/dateHelper';

interface Product {
  id: string;
  photoUrl: string;
  title: string;
  description: string;
  pricing: string;
  tag: string;
  pageId?: string;
  eventId?: string;
  createdAt: any;
  specs?: any;
}

const DEFAULT_SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'sample-phone-pro',
    title: 'DMM Ultra Phone Pro Max 5G',
    tag: 'Mobile Phone',
    pricing: '54,990',
    photoUrl: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&auto=format&fit=crop&q=80',
    description: `Flagship smartphone engineered with cutting-edge mobile silicon for creators and multitaskers.

Processor: DMM Octa-Core 3.4GHz Ultra Bionic 5G Chipset
DMM Os: DMM OS Mobile 16 (Pro Edition)
RAM: 12GB LPDDR5X Ultra-Fast RAM
Storage: 256GB UFS 4.0 High-Speed Internal Storage
SIM Card: Dual Nano-SIM + Dual eSIM 5G Standby
Network: 5G Ultra-Wideband, Wi-Fi 7, Bluetooth 5.4, NFC, Dual-Band GPS
Width and Height: 147.6 mm (Height) × 71.6 mm (Width) × 7.8 mm (Depth)
Battery: 5,000 mAh All-Day Battery (67W Super Fast Charging)
Camera: 50MP OIS Main + 12MP Ultra-Wide + 12MP Front AI Selfie Camera
Video Resolution: 4K UHD @ 60fps Video Recording & 1080p Slo-Mo @ 240fps
Display: 6.7" Dynamic AMOLED 2X Display (120Hz Adaptive Refresh Rate)`,
    createdAt: new Date().toISOString()
  },
  {
    id: 'sample-laptop-swift',
    title: 'DMM SwiftBook Pro 16 Laptop',
    tag: 'Laptop',
    pricing: '89,990',
    photoUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80',
    description: `Next-generation creator workstation laptop built for heavy editing, 3D rendering, and coding workflows.

Processor: DMM M-Series Pro 12-Core Silicon (Up to 4.2 GHz)
DMM Os: DMM OS Desktop Pro 2026 Edition
RAM: 16GB LPDDR5X High-Speed Unified RAM
Storage: 512GB PCIe Gen4 NVMe Ultra-Fast SSD
SIM Card: Integrated eSIM Cellular Slot (Optional 5G Data)
Network: Wi-Fi 7 Tri-Band (802.11be), Bluetooth 5.4, Gigabit LAN
Width and Height: 312.6 mm (W) × 221.2 mm (H) × 15.5 mm (Thickness)
Battery: 75Wh Lithium-Polymer (Up to 18 hrs, 100W USB-C Fast Charge)
Camera: 1080p FHD Studio HDR WebCam with Spatial Audio Mic
Video Resolution: 4K UHD @ 60fps External Display & 1080p 60fps Recording
Display: 15.6" Liquid Retina QHD+ (2560 × 1600), 165Hz IPS Anti-Glare`,
    createdAt: new Date().toISOString()
  },
  {
    id: 'sample-tablet-studio',
    title: 'DMM Tab Studio Ultra 11" Tablet',
    tag: 'Tablet',
    pricing: '42,990',
    photoUrl: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800&auto=format&fit=crop&q=80',
    description: `Ultra-thin portable tablet for digital illustration, document signing, and ultra-smooth media streaming.

Processor: DMM Octa-Core Bionic Tab Processor (3.2 GHz)
DMM Os: DMM OS Tablet Touch v5.0 with Split-Screen AI
RAM: 8GB LPDDR5 High-Speed RAM
Storage: 256GB High-Speed Flash Storage (Expandable MicroSD up to 1TB)
SIM Card: Nano-SIM + eSIM 5G Cellular Connectivity
Network: 5G Sub-6GHz, Wi-Fi 6E (802.11ax), Bluetooth 5.3, GPS
Width and Height: 247.6 mm (H) × 178.5 mm (W) × 6.1 mm (Ultra-Thin)
Battery: 8,800 mAh Long-Life Battery (45W Fast Charging)
Camera: 13MP Ultra Clear Rear Camera + 12MP Ultra-Wide Front with Center Stage
Video Resolution: 4K UHD @ 30fps Video Recording & 1080p HD Video Calls
Display: 11.0" Ultra Retina OLED (2388 × 1668), 120Hz ProMotion Multi-Touch`,
    createdAt: new Date().toISOString()
  },
  {
    id: 'sample-merch-hoodie',
    title: 'DMM Creator Studio Heavyweight Hoodie',
    tag: 'Merchandise',
    pricing: '1,890',
    photoUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80',
    description: 'Official DMM creator hoodie crafted from 400 GSM brushed organic cotton. Designed with double-layered hood, kangaroo pocket, and embroidered sleeve emblem.',
    createdAt: new Date().toISOString()
  }
];

export const ProductsView: React.FC = () => {
  const [products, setProducts] = useState<Product[]>(DEFAULT_SAMPLE_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [addedToCartId, setAddedToCartId] = useState<string | null>(null);
  const [uid, setUid] = useState<string | null>(null);

  // Inline description editing state inside View Products Full Section
  const [isEditingInlineDesc, setIsEditingInlineDesc] = useState(false);
  const [inlineDescText, setInlineDescText] = useState('');
  const [savingDesc, setSavingDesc] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUid(user?.uid || null);
    });
    return () => unsubscribe();
  }, []);

  const fetchProducts = async () => {
    if (!uid) {
      setProducts(DEFAULT_SAMPLE_PRODUCTS);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const q = query(collection(db, `users/${uid}/products`));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
        setProducts(productsData);
      } else {
        setProducts(DEFAULT_SAMPLE_PRODUCTS);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts(DEFAULT_SAMPLE_PRODUCTS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (uid) {
      fetchProducts();
    } else {
      setLoading(false);
    }
  }, [uid]);

  // When a product is selected for View Product Full Section, reset inline description state
  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setInlineDescText(product.description || '');
    setIsEditingInlineDesc(false);
  };

  const handleSaveInlineDescription = async () => {
    if (!selectedProduct) return;
    setSavingDesc(true);
    const newDesc = inlineDescText.trim();
    const updatedProd: Product = {
      ...selectedProduct,
      description: newDesc,
      updatedAt: new Date().toISOString()
    } as Product;

    setSelectedProduct(updatedProd);
    setProducts((prev) => prev.map((p) => (p.id === selectedProduct.id ? updatedProd : p)));
    setIsEditingInlineDesc(false);

    if (uid && !selectedProduct.id.startsWith('sample-')) {
      try {
        const prodRef = doc(db, `users/${uid}/products`, selectedProduct.id);
        await updateDoc(prodRef, {
          description: newDesc,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.error('Error saving updated description:', err);
      }
    }
    setSavingDesc(false);
  };

  const handleDelete = async (productId: string) => {
    if (!uid) return;
    await deleteDoc(doc(db, `users/${uid}/products`, productId));
    if (selectedProduct?.id === productId) {
      setSelectedProduct(null);
    }
    fetchProducts();
  };

  const handleAddToCart = (product: Product) => {
    setAddedToCartId(product.id);
    setTimeout(() => setAddedToCartId(null), 2500);
  };

  const handleSpecsUpdated = (updatedSpecs: any) => {
    if (selectedProduct) {
      const updated = { ...selectedProduct, specs: updatedSpecs };
      setSelectedProduct(updated);
      setProducts((prev) => prev.map((p) => (p.id === selectedProduct.id ? updated : p)));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <Package size={22} className="text-indigo-600 dark:text-indigo-400" />
            <span>Creator Products</span>
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Manage your store items, pricing, and product descriptions.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer shadow-xs min-h-[40px]"
        >
          <Plus size={16} /> Create Product
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><Loader2 className="animate-spin text-zinc-400" size={28} /></div>
      ) : !uid ? (
        <div className="text-center p-12 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-zinc-500">
          Please sign in to view and manage your store products.
        </div>
      ) : products.length === 0 ? (
        <div className="text-center p-12 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto">
            <Package size={24} />
          </div>
          <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">No products created yet</p>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Click &quot;Create Product&quot; to add your first product with full title, image, price, and detailed description.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Plus size={14} /> Create First Product
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map(product => (
            <div
              key={product.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Product Image Cover Top */}
                <div
                  onClick={() => handleOpenProduct(product)}
                  className="relative aspect-video bg-zinc-100 dark:bg-zinc-800 overflow-hidden cursor-pointer"
                >
                  <img
                    src={product.photoUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60'}
                    alt={product.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60';
                    }}
                  />
                  {product.tag && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-zinc-950/80 text-white backdrop-blur-md border border-white/20 shadow-xs">
                      {product.tag}
                    </span>
                  )}
                  <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-indigo-600/95 text-white font-extrabold text-xs shadow-md backdrop-blur-xs">
                    ₱{product.pricing}
                  </span>
                </div>

                {/* Content */}
                <div className="p-4 space-y-1.5">
                  <h3
                    onClick={() => handleOpenProduct(product)}
                    className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer truncate"
                  >
                    {product.title}
                  </h3>
                  {product.description && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Card Actions */}
              <div className="p-4 pt-0 flex items-center justify-between gap-2 border-t border-zinc-100 dark:border-zinc-800/85 mt-3">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye size={14} />
                  <span>View</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(product)}
                    className="text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 p-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 transition cursor-pointer"
                    title="Edit"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddToCart(product)}
                    className="text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <ShoppingCart size={14} />
                    <span>{addedToCartId === product.id ? 'Added!' : 'Cart'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(product.id)}
                    className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-2 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900/50 transition cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 1. View Product Popup Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div
            id="view-products-full-section"
            className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="view-product-popup-title"
          >
            {/* Popup Header */}
            <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Package size={16} />
                </div>
                <div>
                  <h3 id="view-product-popup-title" className="text-base font-black text-zinc-900 dark:text-zinc-50 truncate">
                    Product Details
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Store item information &amp; description
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="w-8 h-8 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer shrink-0"
                aria-label="Close product popup"
              >
                <X size={18} />
              </button>
            </div>

            {/* Popup Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {/* Product Cover Photo */}
              <div className="aspect-video sm:aspect-square max-h-72 w-full rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 relative shadow-inner">
                <img
                  src={selectedProduct.photoUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60'}
                  alt={selectedProduct.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60';
                  }}
                />
                {selectedProduct.tag && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold bg-zinc-950/80 text-white backdrop-blur-md border border-white/20 flex items-center gap-1 shadow-md">
                    <Tag size={11} />
                    <span>{selectedProduct.tag}</span>
                  </span>
                )}
              </div>

              {/* Title & Price Header */}
              <div className="space-y-1">
                <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-50 leading-snug">
                  {selectedProduct.title}
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                    ₱{selectedProduct.pricing}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    PHP Retail Price
                  </span>
                </div>
              </div>

              {/* Metadata & Published / Edited Date and Time */}
              {(() => {
                const { publishedText, editedText } = getPublishedAndEditedDateTime(selectedProduct);
                if (!selectedProduct.pageId && !selectedProduct.eventId && !publishedText && !editedText) {
                  return null;
                }
                return (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800">
                    {selectedProduct.pageId && (
                      <div className="flex items-center gap-1">
                        <Globe size={13} className="text-zinc-400" />
                        <span>Page: <strong className="text-zinc-700 dark:text-zinc-300">{selectedProduct.pageId}</strong></span>
                      </div>
                    )}
                    {selectedProduct.eventId && (
                      <div className="flex items-center gap-1">
                        <Calendar size={13} className="text-zinc-400" />
                        <span>Event: <strong className="text-zinc-700 dark:text-zinc-300">{selectedProduct.eventId}</strong></span>
                      </div>
                    )}
                    {publishedText && (
                      <div className="flex items-center gap-1 tabular-nums">
                        <Calendar size={13} className="text-zinc-400 shrink-0" />
                        <span>Published: <strong className="text-zinc-700 dark:text-zinc-300">{publishedText}</strong></span>
                      </div>
                    )}
                    {editedText && (
                      <div className="flex items-center gap-1 tabular-nums">
                        <Pencil size={13} className="text-zinc-400 shrink-0" />
                        <span>Edited: <strong className="text-zinc-700 dark:text-zinc-300">{editedText}</strong></span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 🌟 Main Product Description Section */}
              <div className="space-y-2 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    <FileText size={15} className="text-indigo-600 dark:text-indigo-400" />
                    <span>Product Description</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Insert Specs Template button when editing */}
                    {isEditingInlineDesc && (
                      <button
                        type="button"
                        onClick={() => {
                          const cat = detectDeviceCategory(selectedProduct);
                          const tpl = getSpecsTemplate(cat);
                          setInlineDescText((prev) => (prev ? `${prev.trim()}\n\n${tpl}` : tpl));
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold border border-indigo-200 dark:border-indigo-800 transition cursor-pointer"
                        title="Add technical specifications template into description"
                      >
                        <Sparkles size={11} />
                        <span>Insert Specs Template</span>
                      </button>
                    )}

                    {!isEditingInlineDesc ? (
                      <button
                        type="button"
                        onClick={() => {
                          setInlineDescText(selectedProduct.description || '');
                          setIsEditingInlineDesc(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-[11px] font-bold transition cursor-pointer"
                        title="Edit description to dynamically update Technical Specifications"
                      >
                        <Pencil size={12} />
                        <span>Edit Description</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setIsEditingInlineDesc(false)}
                          className="px-2 py-1 rounded-lg text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 text-[11px] font-semibold transition cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveInlineDescription}
                          disabled={savingDesc}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
                        >
                          {savingDesc ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                          <span>Save Description</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {isEditingInlineDesc ? (
                  <div className="space-y-1.5">
                    <textarea
                      value={inlineDescText}
                      onChange={(e) => setInlineDescText(e.target.value)}
                      rows={8}
                      placeholder="Enter description and specifications (e.g. Processor: ..., DMM Os: ..., RAM: ..., Storage: ...)..."
                      className="w-full p-3.5 rounded-2xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-mono resize-y shadow-inner"
                    />
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                      <Sparkles size={11} className="text-indigo-500" />
                      <span>The Technical Specifications below updates in real time to what you enter in this description!</span>
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80 text-xs sm:text-sm text-zinc-800 dark:text-white leading-relaxed whitespace-pre-wrap">
                    {selectedProduct.description ? (
                      selectedProduct.description
                    ) : (
                      <span className="text-zinc-400 italic">
                        No description provided for this product. Click "Edit Description" to enter specifications.
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* ⚡ Specifications List for Mobile, Laptop, and Tablet Products Only */}
              <ProductSpecsList
                product={selectedProduct}
                uid={uid}
                onSpecsUpdated={handleSpecsUpdated}
                liveDescription={isEditingInlineDesc ? inlineDescText : selectedProduct.description}
              />
            </div>

            {/* Popup Footer Actions */}
            <div className="p-4 sm:p-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const toEdit = selectedProduct;
                    setSelectedProduct(null);
                    setEditingProduct(toEdit);
                  }}
                  className="py-2.5 px-4 rounded-xl text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs font-bold transition flex items-center justify-center gap-1.5 border border-indigo-200 dark:border-indigo-900/50 cursor-pointer min-h-[40px]"
                  title="Edit this product's description, title, pricing, or photo"
                >
                  <Pencil size={14} />
                  <span>Edit Product</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(selectedProduct.id)}
                  className="py-2.5 px-4 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition flex items-center justify-center gap-1.5 border border-rose-200 dark:border-rose-900/50 cursor-pointer min-h-[40px]"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="flex-1 sm:flex-none py-2.5 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold transition cursor-pointer min-h-[40px]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleAddToCart(selectedProduct)}
                  className="flex-1 sm:flex-none py-2.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer min-h-[40px]"
                >
                  <ShoppingCart size={15} />
                  <span>{addedToCartId === selectedProduct.id ? 'Added to Cart!' : 'Add to Cart'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Create / Edit Product Modal */}
      {(isModalOpen || editingProduct) && uid && (
        <CreateProductModal
          uid={uid}
          productToEdit={editingProduct}
          onClose={() => {
            setIsModalOpen(false);
            setEditingProduct(null);
            fetchProducts();
          }}
        />
      )}
    </div>
  );
};

