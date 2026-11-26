import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Printer,
  X,
  FileText,
  Calendar,
  Tag as TagIcon,
  Eye,
  EyeOff,
  Heart,
  MessageSquare,
  Share2,
  Columns2,
  Columns3,
  Columns4,
  Image as ImageIcon,
  Check,
  Sparkles,
  Layers,
  ExternalLink
} from 'lucide-react';
import { getVideoThumbnail } from '../utils/videoHelper';
import { getFormattedCreationDate } from '../utils/dateHelper';
import { getCategoryThumbnailSvg } from './TopContentBreakdownWidget';

export interface BulkPrintModalProps {
  isOpen: boolean;
  selectedItems: any[];
  activeSubTab?: string;
  activeSection?: string;
  currentUserProfile?: any;
  currentUser?: any;
  onClose: () => void;
}

export default function BulkPrintModal({
  isOpen,
  selectedItems,
  activeSubTab = 'Media',
  activeSection = 'Feed',
  currentUserProfile,
  currentUser,
  onClose
}: BulkPrintModalProps) {
  const [columns, setColumns] = useState<2 | 3 | 4>(2);
  const [showThumbnails, setShowThumbnails] = useState(true);
  const [showMetrics, setShowMetrics] = useState(true);
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [showTags, setShowTags] = useState(true);
  const [showLinks, setShowLinks] = useState(false);

  // Resolution helper for thumbnails
  const resolveThumbnail = (item: any) => {
    if (item?.coverPhoto && typeof item.coverPhoto === 'string' && item.coverPhoto.trim()) return item.coverPhoto.trim();
    if (item?.photo && typeof item.photo === 'string' && item.photo.trim()) return item.photo.trim();
    if (item?.photoUrl && typeof item.photoUrl === 'string' && item.photoUrl.trim()) return item.photoUrl.trim();
    if (item?.thumbnail && typeof item.thumbnail === 'string' && item.thumbnail.trim()) return item.thumbnail.trim();
    if (item?.thumbnailUrl && typeof item.thumbnailUrl === 'string' && item.thumbnailUrl.trim()) return item.thumbnailUrl.trim();
    if (item?.mediaUrl && typeof item.mediaUrl === 'string' && item.mediaUrl.trim()) return item.mediaUrl.trim();
    if (item?.image && typeof item.image === 'string' && item.image.trim()) return item.image.trim();
    if (item?.imageUrl && typeof item.imageUrl === 'string' && item.imageUrl.trim()) return item.imageUrl.trim();
    if (Array.isArray(item?.photos) && item.photos[0]) return item.photos[0];
    if (Array.isArray(item?.images) && item.images[0]) return item.images[0];
    if (item?.poll?.coverPhoto) return item.poll.coverPhoto;
    if (item?.quiz?.coverPhoto) return item.quiz.coverPhoto;

    const vidUrl = item?.videoUrl || item?.url || item?.mediaLink || item?.embedUrl;
    const detected = getVideoThumbnail(vidUrl, item?.coverPhoto);
    if (detected) return detected;

    return getCategoryThumbnailSvg(activeSubTab || 'Media', item?.title || 'Media', item?.id || '');
  };

  const handlePrint = () => {
    window.print();
  };

  const printDateStr = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date());
  }, []);

  if (!isOpen) return null;

  const gridColsClass =
    columns === 2
      ? 'grid-cols-1 sm:grid-cols-2 print:grid-cols-2'
      : columns === 3
        ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 print:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4 print:grid-cols-4';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-sm overflow-hidden">
        {/* Print Stylesheet overrides */}
        <style>{`
          @media print {
            @page {
              margin: 12mm 10mm;
              size: auto;
            }
            body {
              background: #ffffff !important;
              color: #09090b !important;
              font-family: system-ui, -apple-system, sans-serif !important;
            }
            body * {
              visibility: hidden;
            }
            #printable-summary-sheet, #printable-summary-sheet * {
              visibility: visible;
            }
            #printable-summary-sheet {
              position: absolute;
              left: 0;
              top: 0;
              width: 100% !important;
              min-width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
              color: #09090b !important;
              box-shadow: none !important;
              border: none !important;
            }
            .no-print, .no-print * {
              display: none !important;
              visibility: hidden !important;
            }
            .print-card-break {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
              margin-bottom: 12px !important;
            }
          }
        `}</style>

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-5xl h-[92vh] max-h-[900px] bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-white"
          role="dialog"
          aria-modal="true"
          aria-labelledby="print-modal-title"
        >
          {/* Modal Header (no-print) */}
          <div className="no-print flex items-center justify-between px-5 py-4 border-b border-zinc-800/80 bg-zinc-900/90 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#3895CF]/20 text-[#3895CF] flex items-center justify-center border border-[#3895CF]/30">
                <Printer size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 id="print-modal-title" className="text-base font-bold text-white tracking-tight">
                    Printable Media Summary
                  </h3>
                  <span className="text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-[#3895CF]/20 text-[#3895CF] border border-[#3895CF]/40">
                    {selectedItems.length} {selectedItems.length === 1 ? 'Item' : 'Items'}
                  </span>
                  <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300">
                    {activeSubTab} &bull; {activeSection}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Print-optimized grid preview. Use the controls below to configure layout before printing or exporting to PDF.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3895CF] hover:bg-[#3283b8] active:bg-[#2d73a1] text-white text-xs font-bold transition-all shadow-md cursor-pointer active:scale-95"
                title="Open browser print dialog"
              >
                <Printer size={15} />
                <span>Print Summary</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                title="Close modal (Esc)"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Interactive Toolbar for Print Customization (no-print) */}
          <div className="no-print px-5 py-3 border-b border-zinc-800/60 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
            {/* Grid Columns Selector */}
            <div className="flex items-center gap-2">
              <span className="text-zinc-400 font-medium">Grid Columns:</span>
              <div className="flex items-center gap-1 bg-zinc-800/80 p-1 rounded-xl border border-zinc-700/60">
                <button
                  type="button"
                  onClick={() => setColumns(2)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    columns === 2
                      ? 'bg-[#3895CF] text-white shadow-xs'
                      : 'text-zinc-300 hover:bg-zinc-700/60'
                  }`}
                  title="2 Columns (Recommended for Standard Paper)"
                >
                  <Columns2 size={13} />
                  <span>2 Cols</span>
                </button>
                <button
                  type="button"
                  onClick={() => setColumns(3)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    columns === 3
                      ? 'bg-[#3895CF] text-white shadow-xs'
                      : 'text-zinc-300 hover:bg-zinc-700/60'
                  }`}
                  title="3 Columns (Compact Catalog)"
                >
                  <Columns3 size={13} />
                  <span>3 Cols</span>
                </button>
                <button
                  type="button"
                  onClick={() => setColumns(4)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    columns === 4
                      ? 'bg-[#3895CF] text-white shadow-xs'
                      : 'text-zinc-300 hover:bg-zinc-700/60'
                  }`}
                  title="4 Columns (High Density Overview)"
                >
                  <Columns4 size={13} />
                  <span>4 Cols</span>
                </button>
              </div>
            </div>

            {/* Content Toggles */}
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <label className="flex items-center gap-1.5 cursor-pointer text-zinc-300 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={showThumbnails}
                  onChange={(e) => setShowThumbnails(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-800 text-[#3895CF] focus:ring-[#3895CF]"
                />
                <span>Thumbnails</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-zinc-300 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={showDescriptions}
                  onChange={(e) => setShowDescriptions(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-800 text-[#3895CF] focus:ring-[#3895CF]"
                />
                <span>Descriptions</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-zinc-300 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={showMetrics}
                  onChange={(e) => setShowMetrics(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-800 text-[#3895CF] focus:ring-[#3895CF]"
                />
                <span>Metrics & Stats</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-zinc-300 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={showTags}
                  onChange={(e) => setShowTags(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-800 text-[#3895CF] focus:ring-[#3895CF]"
                />
                <span>Tags</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-zinc-300 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={showLinks}
                  onChange={(e) => setShowLinks(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-800 text-[#3895CF] focus:ring-[#3895CF]"
                />
                <span>Source Links</span>
              </label>
            </div>
          </div>

          {/* Printable Sheet Canvas / Scrollable Preview */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-zinc-950/60 print:p-0 print:bg-white">
            <div
              id="printable-summary-sheet"
              className="max-w-4xl mx-auto bg-white text-zinc-900 rounded-2xl p-6 sm:p-8 shadow-xl print:shadow-none print:border-none print:p-0 print:max-w-full"
            >
              {/* Document Print Header */}
              <div className="border-b-2 border-zinc-900 pb-4 mb-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                      Digital Media Workspace &bull; Catalog Summary
                    </span>
                    <h1 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight mt-0.5">
                      Selected Media Summary Report
                    </h1>
                    <p className="text-xs text-zinc-600 mt-1">
                      Comprehensive printable catalog and engagement metrics for selected records.
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-3 py-1 rounded-lg text-xs font-black bg-zinc-100 text-zinc-800 border border-zinc-200">
                      {selectedItems.length} {selectedItems.length === 1 ? 'Item' : 'Items'}
                    </span>
                    <p className="text-[11px] text-zinc-500 font-medium mt-1">
                      {activeSubTab} &bull; {activeSection}
                    </p>
                  </div>
                </div>

                {/* Metadata Details Ribbon */}
                <div className="mt-3.5 pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-600">
                  <div className="flex items-center gap-3">
                    <span>
                      <strong className="text-zinc-900 font-bold">Generated:</strong> {printDateStr}
                    </span>
                    <span>&bull;</span>
                    <span>
                      <strong className="text-zinc-900 font-bold">Author:</strong>{' '}
                      {currentUserProfile?.fullName || currentUser?.displayName || currentUser?.email || 'Workspace User'}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-zinc-400">
                    ID: DMM-PRT-{Date.now().toString().slice(-6)}
                  </div>
                </div>
              </div>

              {/* Media Items Grid */}
              <div className={`grid ${gridColsClass} gap-4`}>
                {selectedItems.map((item, index) => {
                  const thumb = resolveThumbnail(item);
                  const dateInfo = getFormattedCreationDate(item.createdAt || item.updatedAt || item.date);
                  const itemLikes = typeof item.likesCount === 'number' ? item.likesCount : (item.likes || 0);
                  const itemComments = typeof item.commentsCount === 'number' ? item.commentsCount : 0;
                  const itemShares = typeof item.sharesCount === 'number' ? item.sharesCount : (item.shares || 0);
                  const itemViews = typeof item.views === 'number' ? item.views : 0;
                  const itemTags: string[] = Array.isArray(item.tags) ? item.tags : [];
                  const isPublic = item.isPublic !== false;
                  const itemUrl = item.url || item.videoUrl || item.mediaLink || '';

                  return (
                    <div
                      key={item.id || index}
                      className="print-card-break border border-zinc-200 rounded-xl p-3.5 bg-white flex flex-col justify-between hover:border-zinc-300 transition-colors"
                    >
                      <div>
                        {/* Top Metadata Row: Index, Category, Visibility */}
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full bg-zinc-900 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                              {index + 1}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-600 px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200/80">
                              {item.category || activeSubTab || 'Media'}
                            </span>
                          </div>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 ${
                            isPublic ? 'text-emerald-700 bg-emerald-50' : 'text-zinc-500 bg-zinc-100'
                          }`}>
                            {isPublic ? <Eye size={10} /> : <EyeOff size={10} />}
                            <span>{isPublic ? 'Public' : 'Private'}</span>
                          </span>
                        </div>

                        {/* Thumbnail Image */}
                        {showThumbnails && thumb && (
                          <div className="mb-2.5 rounded-lg overflow-hidden border border-zinc-200 bg-zinc-50 aspect-video relative">
                            <img
                              src={thumb}
                              alt={item.title || 'Media thumbnail'}
                              className="w-full h-full object-cover"
                              loading="lazy"
                              crossOrigin="anonymous"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          </div>
                        )}

                        {/* Title */}
                        <h4 className="text-xs sm:text-sm font-black text-zinc-900 leading-snug tracking-tight line-clamp-2">
                          {item.title || item.name || 'Untitled Item'}
                        </h4>

                        {/* Description */}
                        {showDescriptions && (item.description || item.content || item.summary) && (
                          <p className="text-[11px] text-zinc-600 mt-1 line-clamp-2 leading-relaxed">
                            {item.description || item.content || item.summary}
                          </p>
                        )}

                        {/* Product Pricing Details if applicable */}
                        {item.pricing?.price && (
                          <div className="mt-1.5 text-xs font-bold text-emerald-800">
                            Price: ₱{Number(item.pricing.price).toLocaleString()}
                            {item.pricing.stock !== undefined && ` • Stock: ${item.pricing.stock}`}
                          </div>
                        )}

                        {/* Poll Options if applicable */}
                        {item.poll?.options && (
                          <div className="mt-1.5 space-y-1">
                            {item.poll.options.slice(0, 3).map((opt: any, oIdx: number) => (
                              <div key={oIdx} className="text-[10px] text-zinc-600 flex justify-between bg-zinc-50 px-2 py-0.5 rounded">
                                <span className="truncate">{opt.text}</span>
                                <span className="font-bold">{opt.votes || 0} votes</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Tags list */}
                        {showTags && itemTags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {itemTags.slice(0, 4).map((tag, tIdx) => (
                              <span
                                key={tIdx}
                                className="text-[9px] font-semibold text-zinc-600 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200"
                              >
                                #{tag}
                              </span>
                            ))}
                            {itemTags.length > 4 && (
                              <span className="text-[9px] font-medium text-zinc-400">
                                +{itemTags.length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Card Footer: Metrics & Dates */}
                      <div className="mt-3 pt-2.5 border-t border-zinc-100 text-[10px] text-zinc-500">
                        {showMetrics && (
                          <div className="flex items-center gap-3 mb-1.5 font-semibold text-zinc-700">
                            <span className="flex items-center gap-1">
                              <Heart size={10} className="text-rose-500" />
                              {itemLikes.toLocaleString()}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare size={10} className="text-emerald-500" />
                              {itemComments.toLocaleString()}
                            </span>
                            <span className="flex items-center gap-1">
                              <Share2 size={10} className="text-sky-500" />
                              {itemShares.toLocaleString()}
                            </span>
                            {itemViews > 0 && (
                              <span>
                                {itemViews.toLocaleString()} views
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-1 text-[9px] text-zinc-400">
                          <span>
                            {dateInfo?.exactTooltip || 'Recently updated'}
                          </span>
                          <span className="font-mono text-zinc-400 truncate max-w-[80px]">
                            {item.id ? `#${item.id.slice(-6)}` : ''}
                          </span>
                        </div>

                        {showLinks && itemUrl && (
                          <div className="mt-1 pt-1 border-t border-zinc-100 font-mono text-[9px] text-zinc-400 truncate">
                            URL: {itemUrl}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Document Print Footer */}
              <div className="mt-8 pt-4 border-t border-zinc-200 flex items-center justify-between text-[10px] text-zinc-500">
                <div>
                  <span>DMM Digital Media Suite &bull; Confidential Media Asset Summary</span>
                </div>
                <div>
                  <span>Total Records: {selectedItems.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Modal Bottom Actions (no-print) */}
          <div className="no-print px-5 py-3 border-t border-zinc-800 bg-zinc-900/95 flex items-center justify-between shrink-0">
            <span className="text-xs text-zinc-400">
              Tip: In the print dialog, select <strong className="text-zinc-200">"Save as PDF"</strong> to export as a portable document.
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Close Preview
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#3895CF] hover:bg-[#3283b8] active:bg-[#2d73a1] text-white text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                <Printer size={14} />
                <span>Print ({selectedItems.length})</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
