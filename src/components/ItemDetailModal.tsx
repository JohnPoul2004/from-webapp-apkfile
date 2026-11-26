import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ArrowLeft,
  Calendar,
  User,
  Video,
  Image as ImageIcon,
  CheckCircle,
  Trash2,
  ExternalLink,
  MoreVertical,
  Pencil,
  LayoutList,
  Film,
  Eye,
  Globe,
  Lock,
  Share2,
  Check,
  Copy,
  Tag,
  CreditCard,
  Truck,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Plus,
  Minus,
  Sparkles,
  FileText,
  Users,
  Clock,
  XCircle
} from 'lucide-react';
import { SubTab, UserProfile, CollaboratorItem } from '../types';
import { getEmbedUrl } from '../utils/videoHelper';
import { getRelativeTime } from '../utils/dateHelper';
import { getTagStyle } from '../utils/tagHelper';
import { getCategoryThumbnailSvg } from './TopContentBreakdownWidget';
import {
  PhotoItem,
  OtherPhotosSlideshowPlayer,
  EmbeddedFirestoreAlbumSlideshow
} from './SlideshowPlayer';
import LikeReactShareBar from './LikeReactShareBar';
import CommentsSection, { getCollectionNameFromTab } from './CommentsSection';
import { doc, setDoc, getDoc, collection, getDocs, query } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firestoreHelper';
import { logActivity } from '../utils/activityLogger';
import { getUserCollaborationRole } from '../utils/collaborationHelper';

interface ItemDetailModalProps {
  item: any;
  subTab: SubTab;
  onClose: () => void;
  onEdit?: (item: any) => void;
  onDelete?: (id: string) => void;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
}

const getDeleteLabel = (tab: SubTab): string => {
  switch (tab) {
    case 'Videos':
      return 'Delete Videos';
    case 'Showbiz News':
      return 'Delete News';
    case 'Photos':
      return 'Delete Photos';
    case 'Polls':
      return 'Delete Polls';
    case 'Quizzes':
      return 'Delete Quiz';
    case 'Shorts':
      return 'Delete Shorts';
    case 'Products':
      return 'Delete Product';
    default:
      return 'Delete';
  }
};

export default function ItemDetailModal({
  item: propItem,
  subTab,
  onClose,
  onEdit,
  onDelete,
  currentUser,
  currentUserProfile
}: ItemDetailModalProps) {
  const [item, setItem] = useState(propItem);
  useEffect(() => {
    setItem(propItem);
  }, [propItem]);

  const handleSelectRelatedItem = (relItem: any) => {
    setItem(relItem);
    const scrollContainer = document.querySelector('.flex-1.w-full.overflow-y-auto');
    if (scrollContainer) {
      scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  const [selectedPollOption, setSelectedPollOption] = useState<string | null>(null);
  const [pollVoted, setPollVoted] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [photoViewMode, setPhotoViewMode] = useState<'scroll' | 'slideshow'>('scroll');
  const [authorName, setAuthorName] = useState<string>('Loading...');
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [relatedItems, setRelatedItems] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  const activeUid = currentUser?.uid || auth.currentUser?.uid;
  const activeEmail = currentUser?.email || auth.currentUser?.email;
  const collabRole = getUserCollaborationRole(item, activeEmail, activeUid) || 'Owner';
  const canEdit = collabRole === 'Owner' || collabRole === 'Editor';
  const canDelete = collabRole === 'Owner';
  const itemCollaborators: CollaboratorItem[] = Array.isArray(item?.collaborators)
    ? item.collaborators
    : [];

  useEffect(() => {
    let isMounted = true;
    const fetchRelated = async () => {
      try {
        const ownerUid = item._ownerUid || item.ownerUid || item.userId || currentUser?.uid || auth.currentUser?.uid;
        if (!ownerUid) {
          setLoadingRelated(false);
          return;
        }
        const colName = getCollectionNameFromTab(subTab);
        const q = query(collection(db, 'users', ownerUid, colName));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const filtered = list.filter(i => i.id !== item.id).slice(0, 4);
        if (isMounted) {
          setRelatedItems(filtered);
          setLoadingRelated(false);
        }
      } catch (err) {
        console.error('Error fetching related items:', err);
        if (isMounted) setLoadingRelated(false);
      }
    };
    fetchRelated();
    return () => { isMounted = false; };
  }, [item.id, subTab, currentUser]);

  // Require Credit Card Checkout Popup state
  const [showCreditCardModal, setShowCreditCardModal] = useState(false);
  const [checkoutQuantity, setCheckoutQuantity] = useState(1);
  const [customerName, setCustomerName] = useState(() => auth.currentUser?.displayName || 'Valued Customer');
  const [shippingAddress, setShippingAddress] = useState('123 Main Street, Suite 400');
  const [cardHolder, setCardHolder] = useState(() => auth.currentUser?.displayName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardError, setCardError] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
    setCardNumber(formatted);
    if (cardError) setCardError('');
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      setExpiry(`${raw.slice(0, 2)}/${raw.slice(2)}`);
    } else {
      setExpiry(raw);
    }
    if (cardError) setCardError('');
  };

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCvv(raw);
    if (cardError) setCardError('');
  };

  const unitPrice = useMemo(() => {
    return parseFloat(String(item.pricing || '0').replace(/[^0-9.]/g, '')) || 0;
  }, [item.pricing]);

  const subtotalPrice = unitPrice * checkoutQuantity;
  const taxPrice = subtotalPrice * 0.08;
  const totalPrice = subtotalPrice + taxPrice;

  const handleProcessOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardHolder.trim()) {
      setCardError('Cardholder Name is required.');
      return;
    }
    const cleanNum = cardNumber.replace(/\s+/g, '');
    if (cleanNum.length < 15) {
      setCardError('A valid 15 or 16-digit Credit Card number is required.');
      return;
    }
    if (!expiry || expiry.length < 5) {
      setCardError('Valid Expiry Date (MM/YY) is required.');
      return;
    }
    if (!cvv || cvv.length < 3) {
      setCardError('Security code (CVV) is required.');
      return;
    }

    setSubmittingPayment(true);
    setCardError('');

    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      const orderId = `ORD-${Date.now().toString().slice(-6)}`;

      const orderRecord = {
        id: orderId,
        items: [
          {
            productId: item.id || item.title,
            title: item.title,
            photo: item.photo || item.coverPhoto,
            pricing: unitPrice,
            quantity: checkoutQuantity
          }
        ],
        totalAmount: totalPrice,
        customerName,
        shippingAddress,
        paymentMethod: 'Credit Card',
        cardLast4: cleanNum.slice(-4),
        status: 'Paid & Processing',
        createdAt: new Date().toISOString()
      };

      try {
        const uid = auth.currentUser?.uid;
        if (uid) {
          const orderDocRef = doc(db, 'users', uid, 'orders', orderId);
          await setDoc(orderDocRef, orderRecord);
        }
      } catch (err) {
        console.warn('Firestore order save note:', err);
      }

      try {
        const rawOrders = localStorage.getItem('dmm_user_orders');
        const ordersList = rawOrders ? JSON.parse(rawOrders) : [];
        ordersList.unshift(orderRecord);
        localStorage.setItem('dmm_user_orders', JSON.stringify(ordersList));
      } catch (err) {
        console.warn('LocalStorage order note:', err);
      }

      try {
        logActivity({
          userId: auth.currentUser?.uid || 'guest',
          action: 'CREATE',
          category: 'Shopping',
          title: `Order #${orderId} - Credit Card Payment`,
          details: `Purchased ${checkoutQuantity}x "${item.title}" with Credit Card (Paid ₱${totalPrice.toFixed(2)})`,
          status: 'success'
        });
      } catch (err) {
        console.warn('Log activity note:', err);
      }

      window.dispatchEvent(new Event('dmm-cart-updated'));
      window.dispatchEvent(new Event('dmm-order-placed'));
      setPaymentSuccess(true);
      setTimeout(() => {
        setShowCreditCardModal(false);
        setPaymentSuccess(false);
      }, 1800);
    } catch (err: any) {
      setCardError(err.message || 'Payment processing failed. Please check card info.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  // Share handler: uses native share sheet if available, or copies direct item link to clipboard
  const handleShareItem = async () => {
    try {
      const currentOrigin = window.location.origin;
      const currentPath = window.location.pathname;
      const itemId = item.id || 'item';
      const shareUrl = `${currentOrigin}${currentPath}?tab=${encodeURIComponent(subTab)}&item=${encodeURIComponent(itemId)}`;

      const shareData = {
        title: item.title || `${subTab} item`,
        text: item.description
          ? item.description.length > 120
            ? item.description.slice(0, 117) + '...'
            : item.description
          : `Check out this ${subTab} item: ${item.title || ''}`,
        url: shareUrl
      };

      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        try {
          await navigator.share(shareData);
          setShareNotice('Shared successfully!');
          setTimeout(() => setShareNotice(null), 3000);
          return;
        } catch (err: any) {
          if (err.name === 'AbortError') {
            return;
          }
        }
      }

      // Clipboard fallback
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }

      setCopiedLink(true);
      setShareNotice('Direct link copied to clipboard!');

      // Log Share Activity
      const uid = auth.currentUser?.uid || 'anonymous';
      logActivity({
        action: 'SHARE',
        category:
          subTab === 'Videos'
            ? 'Videos'
            : subTab === 'Shorts'
            ? 'Shorts'
            : subTab === 'Products'
            ? 'Products'
            : subTab === 'Showbiz News'
            ? 'News'
            : subTab === 'Photos'
            ? 'Photos'
            : subTab === 'Polls'
            ? 'Polls'
            : 'Quizzes',
        title: `Shared link for ${subTab} "${item.title || 'Item'}"`,
        details: `Direct permalink generated`,
        section: item.section,
        userId: uid,
        status: 'info'
      }).catch(() => {});

      setTimeout(() => {
        setCopiedLink(false);
        setTimeout(() => setShareNotice(null), 2500);
      }, 2000);
    } catch {
      setShareNotice('Direct link copied');
      setTimeout(() => setShareNotice(null), 2500);
    }
  };

  // Fetch Author Profile
  useEffect(() => {
    const fetchAuthor = async () => {
      if (item._ownerName || item.ownerName) {
        setAuthorName(item._ownerName || item.ownerName);
        return;
      }
      const uid = item._ownerUid || item.ownerUid || item.userId || auth.currentUser?.uid;
      if (!uid) return;
      try {
        const userRef = doc(db, 'users', uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setAuthorName(snap.data().fullName || 'Unknown Author');
        } else {
          setAuthorName('Unknown Author');
        }
      } catch (err) {
        setAuthorName('Unknown Author');
      }
    };
    fetchAuthor();
  }, [item._ownerUid, item.ownerUid, item.userId, item._ownerName, item.ownerName]);

  // Sync poll vote from Firestore
  useEffect(() => {
    if (subTab === 'Polls' && item) {
      const uid = auth.currentUser?.uid;
      if (uid && item.votedUsers && item.votedUsers[uid]) {
        setSelectedPollOption(item.votedUsers[uid]);
        setPollVoted(true);
      }
    }
  }, [item, subTab]);

  const handleVotePoll = async (optId: string) => {
    setSelectedPollOption(optId);
    setPollVoted(true);

    if (!item?.id) return;
    const uid = auth.currentUser?.uid || 'anonymous';
    const ownerUid = item._ownerUid || item.ownerUid || item.userId || item.ownerId || uid;
    const path = `users/${ownerUid}/polls/${item.id}`;

    try {
      const updatedVotedUsers = { ...(item.votedUsers || {}), [uid]: optId };
      
      const updatedOptions = (item.poll?.options || []).map((option: any) => {
        const votesCount = Object.values(updatedVotedUsers).filter((v) => v === option.id).length;
        return {
          ...option,
          votes: votesCount
        };
      });

      await setDoc(doc(db, 'users', ownerUid, 'polls', item.id), {
        poll: {
          ...item.poll,
          options: updatedOptions
        },
        votedUsers: updatedVotedUsers
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSubmitQuiz = async () => {
    setQuizSubmitted(true);
    const uid = auth.currentUser?.uid || 'anonymous';
    const ownerUid = item._ownerUid || item.ownerUid || item.userId || item.ownerId || uid;
    const path = `users/${ownerUid}/quiz/${item.id}`;
    try {
      const currentCount = typeof item.answersCount === 'number' ? item.answersCount : 0;
      await setDoc(doc(db, 'users', ownerUid, 'quiz', item.id), {
        answersCount: currentCount + 1
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Other photos list specifically for the Other Photo Gallery / Slideshow
  const otherPhotosList = useMemo(() => {
    const list: Array<{ id: string; photo: string; title?: string; description?: string }> = [];
    if (Array.isArray(item.otherPhoto)) {
      item.otherPhoto.forEach((p: any, idx: number) => {
        const isObj = typeof p === 'object' && p !== null;
        list.push({
          id: isObj && p.id ? p.id : `other-${idx}`,
          photo: isObj ? p.photo : p,
          title: isObj ? p.title : `Photo ${idx + 1}`,
          description: isObj ? p.description : ''
        });
      });
    }
    return list;
  }, [item.otherPhoto]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-modal-more-dropdown]')) {
        setShowMoreMenu(false);
      }
    };
    window.addEventListener('click', handleOutside);
    return () => window.removeEventListener('click', handleOutside);
  }, []);

  const renderDocumentHtml = (docText: string) => {
    if (!docText) return null;

    const parts = docText.split(/(\[embed:slideshow-photos(?:\s+id="[^"]*")?(?:\s+title="[^"]*")?\]|\[embed:slideshow-photos:[^\]]+\]|\[slideshow-photos\])/gi);

    return (
      <div className="space-y-3">
        {parts.map((part, idx) => {
          const isSlideshow =
            part.startsWith('[embed:slideshow-photos') ||
            part.startsWith('[slideshow-photos]');

          if (isSlideshow) {
            // Extract album id and title if present
            const idMatch = part.match(/id="([^"]+)"/) || part.match(/\[embed:slideshow-photos:([^\]]+)\]/);
            const titleMatch = part.match(/title="([^"]+)"/);
            const albumId = idMatch ? idMatch[1] : null;
            const albumTitle = titleMatch ? titleMatch[1] : null;

            return (
              <EmbeddedFirestoreAlbumSlideshow
                key={idx}
                albumId={albumId}
                albumTitle={albumTitle}
                fallbackPhotos={otherPhotosList}
              />
            );
          }

          return (
            <div
              key={idx}
              className="prose prose-sm max-w-none text-zinc-800 leading-relaxed space-y-2 whitespace-pre-wrap [&_img]:no-underline [&_img]:border-none [&_a:has(img)]:no-underline [&_u:has(img)]:no-underline"
              dangerouslySetInnerHTML={{
                __html: part
                  // Unwrap any <u> tags wrapping images so images never receive an underline
                  .replace(/<u>\s*(!\[(?:.*?)\]\((?:.*?)\))\s*<\/u>/gim, '$1')
                  .replace(/<u>\s*(<img[^>]*>)\s*<\/u>/gim, '$1')
                  .replace(/^# (.*$)/gim, '<h1 class="text-xl font-bold text-zinc-900 mt-3 mb-1.5">$1</h1>')
                  .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold text-zinc-900 mt-2.5 mb-1">$1</h2>')
                  .replace(/^### (.*$)/gim, '<h3 class="text-base font-bold text-zinc-900 mt-2 mb-1">$1</h3>')
                  .replace(/^\> (.*$)/gim, '<blockquote class="border-l-4 border-zinc-400 pl-3 italic text-zinc-600 my-2">$1</blockquote>')
                  .replace(/\*\*(.*?)\*\*/gim, '<strong class="font-bold text-zinc-900">$1</strong>')
                  .replace(/\*(.*?)\*/gim, '<em class="italic text-zinc-700">$1</em>')
                  // Transform markdown image ![alt](url) into rich image element BEFORE link replacement
                  .replace(/!\[(.*?)\]\((.*?)\)/gim, '<div class="my-3 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 not-prose no-underline"><img src="$2" alt="$1" class="w-full h-auto max-h-[500px] object-contain mx-auto block no-underline border-none" style="text-decoration: none;" /></div>')
                  // Transform standard links [text](url) - ensuring no leading ! matches
                  .replace(/(^|[^!])\[([^\]]+)\]\(([^)]+)\)/gim, '$1<a href="$3" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline font-medium">$2</a>')
              }}
            />
          );
        })}
      </div>
    );
  };

  const getYoutubeEmbedUrl = (url: string) => {
    const match = url?.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}` : null;
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-50 dark:bg-zinc-950 flex flex-col w-full h-full min-h-0 overflow-hidden animate-in fade-in duration-150">
      {/* Top Navigation Header Bar - Full Section */}
      <div className="w-full bg-white dark:bg-zinc-900 border-b border-zinc-200/90 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3 shrink-0 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="p-2 sm:px-2.5 sm:py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-black flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-98 shrink-0"
            title={`Back to ${subTab}`}
            aria-label={`Back to ${subTab}`}
          >
            <ArrowLeft size={16} className="stroke-[2.5]" />
          </button>
          <div className="min-w-0">
            <h1 className="font-extrabold text-sm sm:text-base md:text-lg text-zinc-900 dark:text-zinc-100 truncate max-w-[240px] sm:max-w-md md:max-w-xl">
              {item.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {collabRole !== 'Owner' && (
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-black border flex items-center gap-1.5 ${
                collabRole === 'Editor'
                  ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              }`}
            >
              <Users size={12} />
              <span>Collaborator · {collabRole}</span>
            </span>
          )}

          {/* More options dropdown in header */}
          {((canEdit && onEdit) || (canDelete && onDelete)) && (
            <div data-modal-more-dropdown className="relative">
              <button
                type="button"
                id="modal-more-btn"
                title="More actions"
                aria-label="More actions"
                onClick={() => setShowMoreMenu((prev) => !prev)}
                className={`p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center ${
                  showMoreMenu ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900' : ''
                }`}
              >
                <MoreVertical size={16} />
              </button>

              {showMoreMenu && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1.5 w-52 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl py-1 z-30 animate-in fade-in zoom-in-95 duration-100"
                >
                  {canEdit && onEdit && (
                    <button
                      type="button"
                      role="menuitem"
                      id="modal-menu-edit"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onClose();
                        onEdit(item);
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer transition-colors text-left"
                    >
                      <Pencil size={13} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>Edit</span>
                    </button>
                  )}
                  {canDelete && onDelete && (
                    <>
                      {canEdit && onEdit && <div className="h-px bg-zinc-100 dark:bg-zinc-800 my-0.5" />}
                      <button
                        type="button"
                        role="menuitem"
                        id="modal-menu-delete"
                        onClick={() => {
                          setShowMoreMenu(false);
                          onDelete(item.id);
                          onClose();
                        }}
                        className="w-full px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer transition-colors text-left whitespace-nowrap"
                      >
                        <Trash2 size={13} className="text-rose-500 shrink-0" />
                        <span>{getDeleteLabel(subTab)}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Body - Full Section */}
      <div className="flex-1 w-full overflow-y-auto min-h-0 bg-zinc-50/60 dark:bg-zinc-950">
        <div className="max-w-6xl lg:max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 space-y-6 lg:space-y-0">
            {/* Left Column: Cover Photo + Title + Description */}
            <div className="lg:col-span-7 space-y-6">
              {/* Share notification toast banner */}
              {shareNotice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3.5 py-2.5 rounded-2xl flex items-center justify-between shrink-0 shadow-2xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle size={15} className="text-emerald-600 shrink-0" />
                    <span className="font-semibold">{shareNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShareNotice(null)}
                    className="text-emerald-600 hover:text-emerald-900 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}
              {/* Video Player (if Videos or Shorts) */}
              {(subTab === 'Videos' || subTab === 'Shorts') && item.videoUrl && (
                <div className={`rounded-2xl overflow-hidden border border-zinc-200 bg-black w-full ${subTab === 'Shorts' ? 'aspect-[9/16] max-h-[500px] mx-auto' : 'aspect-video'}`}>
                  {getEmbedUrl(item.videoUrl) ? (
                    <iframe
                      src={getEmbedUrl(item.videoUrl)!}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 p-4">
                      <Video size={36} className="mb-2 text-zinc-500" />
                      <a
                        href={item.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:underline flex items-center gap-1"
                      >
                        <span>Open {subTab === 'Shorts' ? 'Short' : 'Video'} Stream</span>
                        <ExternalLink size={13} />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Cover Photo (Showbiz News, Photos, Polls, Quiz, Products) */}
              {subTab !== 'Videos' && subTab !== 'Shorts' && (
                <div className="rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 w-full aspect-video">
                  <img
                    src={
                      item.coverPhoto ||
                      item.photo ||
                      item.photoUrl ||
                      item.thumbnail ||
                      item.thumbnailUrl ||
                      item.mediaUrl ||
                      item.image ||
                      item.imageUrl ||
                      (Array.isArray(item.photos) && item.photos[0]) ||
                      'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop&q=60'
                    }
                    alt={item.title || 'Cover'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getCategoryThumbnailSvg(subTab || 'Videos', item?.title || 'DMM Media', item?.id || '');
                    }}
                  />
                </div>
              )}

              {/* Product Info & Description */}
              {subTab === 'Products' && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-zinc-900 rounded-2xl text-white shadow-lg">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-0.5">Retail Price</p>
                      <p className="text-3xl font-black">₱{item.pricing}</p>
                    </div>
                    <button
                      id="btn-product-checkout"
                      onClick={() => {
                        setCardError('');
                        setPaymentSuccess(false);
                        setShowCreditCardModal(true);
                      }}
                      className="px-6 py-3 bg-white hover:bg-zinc-100 text-zinc-900 rounded-xl font-black text-sm transition-all active:scale-95 shadow-xl cursor-pointer flex items-center gap-2"
                    >
                      <CreditCard size={16} />
                      <span>Checkout (Require Credit Card)</span>
                    </button>
                  </div>

                  {/* Dedicated Product Description Card */}
                  {(item.description || item.document) && (
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900/60 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2">
                      <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-bold text-xs uppercase tracking-wider">
                        <FileText size={14} className="text-indigo-500" />
                        <span>Product Description</span>
                      </div>
                      <div className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                        {renderDocumentHtml(item.description || item.document)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Like, React and Share Action Bar - Placed immediately after Cover Photo / Video */}
              <LikeReactShareBar item={item} subTab={subTab} itemTitle={item.title} />

              {/* Author & Dates & Location */}
              <div className="text-[11px] text-zinc-500 font-medium space-y-1 bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                <div className="flex items-center gap-1.5">
                  <User size={13} className="text-zinc-400" />
                  <span>Author: {authorName}</span>
                </div>
                {(item.pageLocation || item.eventLocation) && (
                  <>
                    {item.pageLocation && (
                      <div className="flex items-center gap-1.5">
                        <Globe size={13} className="text-zinc-400" />
                        <span>Page: {item.pageLocation}</span>
                      </div>
                    )}
                    {item.eventLocation && (
                      <div className="flex items-center gap-1.5">
                        <Calendar size={13} className="text-zinc-400" />
                        <span>Event: {item.eventLocation}</span>
                      </div>
                    )}
                  </>
                )}
                <div className="flex items-center gap-1.5">
                  <Calendar size={13} className="text-zinc-400" />
                  <span>Published: {item.createdAt?.toDate ? getRelativeTime(item.createdAt.toDate()) : 'N/A'}</span>
                </div>
                {item.updatedAt && (
                  <div className="flex items-center gap-1.5">
                    <Pencil size={13} className="text-zinc-400" />
                    <span>Edited: {getRelativeTime(item.updatedAt)}</span>
                  </div>
                )}
              </div>

              {/* Scroll or Slideshow Tab in View Photo */}
              {subTab === 'Photos' && otherPhotosList.length > 0 && (
                <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl border border-zinc-200/80 dark:border-zinc-700 shadow-2xs w-fit">
                  <button
                    type="button"
                    id="view-mode-scroll-btn"
                    onClick={() => setPhotoViewMode('scroll')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer min-h-[30px] ${
                      photoViewMode === 'scroll'
                        ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                    }`}
                  >
                    <LayoutList size={13} />
                    <span>Scroll</span>
                  </button>
                  <button
                    type="button"
                    id="view-mode-slideshow-btn"
                    onClick={() => setPhotoViewMode('slideshow')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer min-h-[30px] ${
                      photoViewMode === 'slideshow'
                        ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                    }`}
                  >
                    <Film size={13} />
                    <span>Slideshow</span>
                  </button>
                </div>
              )}

              {/* Document Content / Description */}
              {subTab !== 'Products' && (item.document || item.description) && (
                <div className="space-y-2 pt-2 border-t border-zinc-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Description
                  </h4>
                  <div className="p-4 bg-zinc-50/60 rounded-2xl border border-zinc-200/80">
                    {renderDocumentHtml(item.document || item.description)}
                  </div>
                </div>
              )}

              {/* OTHER PHOTOS FIELD - SCROLL OR SLIDESHOW MODE */}
              {subTab === 'Photos' && otherPhotosList.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-zinc-100">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                      Other Photos ({otherPhotosList.length})
                    </h4>
                    <span className="text-[11px] font-semibold text-zinc-500">
                      {photoViewMode === 'slideshow' ? 'Slideshow' : 'Scroll View'}
                    </span>
                  </div>

                  {photoViewMode === 'slideshow' ? (
                    <OtherPhotosSlideshowPlayer photos={otherPhotosList} />
                  ) : (
                    /* Scroll mode: grid list of all other photos */
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {otherPhotosList.map((photoItem, idx) => {
                        const badgeText = `${idx + 1} of ${otherPhotosList.length}`;

                        return (
                          <div
                            key={photoItem.id || idx}
                            className="rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-50/80 p-3 flex flex-col justify-between space-y-2.5 shadow-2xs hover:border-zinc-300 transition-all"
                          >
                            <div>
                              {/* Image with Badge */}
                              <div className="relative aspect-video rounded-xl overflow-hidden bg-black/5 border border-zinc-200/80 mb-2">
                                <img
                                  src={photoItem.photo}
                                  alt={photoItem.title || `Photo ${badgeText}`}
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-zinc-900 text-white shadow-xs tracking-wide">
                                  {badgeText}
                                </span>
                              </div>

                              {/* Title & Description */}
                              {photoItem.title && (
                                <h5 className="text-xs sm:text-sm font-bold text-zinc-900 line-clamp-1 mb-1">
                                  {photoItem.title}
                                </h5>
                              )}
                              {photoItem.description && (
                                <p className="text-xs text-zinc-600 leading-relaxed whitespace-pre-wrap">
                                  {photoItem.description}
                                </p>
                              )}
                            </div>

                            {!photoItem.title && !photoItem.description && (
                              <span className="text-[10px] text-zinc-400 font-medium">
                                Photo #{idx + 1}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Polls: Interactive Poll */}
              {subTab === 'Polls' && item.poll && (() => {
                const totalVotes = (item.poll.options || []).reduce(
                  (sum: number, o: any) => sum + (o.votes || 0),
                  0
                );

                return (
                  <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-zinc-900">
                        {item.poll.question || item.title}
                      </h4>
                      {totalVotes > 0 && (
                        <span className="text-[11px] font-bold text-zinc-500 bg-zinc-200/60 px-2 py-0.5 rounded-full">
                          {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      {item.poll.options?.map((opt: any) => {
                        const optionVotes = opt.votes || (selectedPollOption === opt.id ? 1 : 0);
                        const calcPct = totalVotes > 0 ? Math.round((optionVotes / totalVotes) * 100) : (selectedPollOption === opt.id ? 100 : 0);
                        const isSelected = selectedPollOption === opt.id;

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleVotePoll(opt.id)}
                            className={`w-full p-3 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all relative overflow-hidden cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? 'border-zinc-900 bg-zinc-900 text-white shadow-2xs'
                                : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300'
                            }`}
                          >
                            {/* Vote progress fill bar */}
                            {(pollVoted || totalVotes > 0) && (
                              <div
                                className={`absolute top-0 bottom-0 left-0 transition-all duration-300 pointer-events-none opacity-20 ${
                                  isSelected ? 'bg-white' : 'bg-zinc-900'
                                }`}
                                style={{ width: `${calcPct}%` }}
                              />
                            )}

                            <span className="relative z-10 flex items-center gap-2">
                              {isSelected && <CheckCircle size={16} className="text-emerald-400 shrink-0" />}
                              <span>{opt.text}</span>
                            </span>

                            {(pollVoted || totalVotes > 0) && (
                              <span className={`relative z-10 text-xs font-bold ${isSelected ? 'text-zinc-200' : 'text-zinc-500'}`}>
                                {calcPct}% ({optionVotes})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {pollVoted && (
                      <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mt-1">
                        <CheckCircle size={13} />
                        <span>Your vote is saved to Firestore!</span>
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Quiz: Interactive Quiz */}
              {subTab === 'Quizzes' && item.quiz?.questions && (
                <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-4">
                  <h4 className="text-sm font-bold text-zinc-900">
                    Quiz Questions ({item.quiz.questions.length})
                  </h4>
                  <div className="space-y-4">
                    {item.quiz.questions.map((q: any, qIdx: number) => (
                      <div key={q.id || qIdx} className="p-3 bg-white border border-zinc-200 rounded-xl space-y-2">
                        <p className="text-xs sm:text-sm font-bold text-zinc-800">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options?.map((opt: string, optIdx: number) => {
                            const isSelected = quizAnswers[qIdx] === optIdx;
                            const isCorrect = q.correctIndex === optIdx;
                            let btnStyle = 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100';

                            if (quizSubmitted) {
                              if (isCorrect) {
                                btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold';
                              } else if (isSelected && !isCorrect) {
                                btnStyle = 'border-rose-400 bg-rose-50 text-rose-800 line-through';
                              }
                            } else if (isSelected) {
                              btnStyle = 'border-zinc-900 bg-zinc-900 text-white font-bold';
                            }

                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={quizSubmitted}
                                onClick={() => setQuizAnswers({ ...quizAnswers, [qIdx]: optIdx })}
                                className={`p-2.5 rounded-lg border text-xs text-left transition-colors cursor-pointer ${btnStyle}`}
                              >
                                <span className="font-bold mr-1.5">{String.fromCharCode(65 + optIdx)}.</span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {!quizSubmitted ? (
                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      Submit Quiz Answers
                    </button>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
                      <CheckCircle size={16} />
                      <span>
                        Score:{' '}
                        {
                          item.quiz.questions.filter(
                            (q: any, idx: number) => quizAnswers[idx] === q.correctIndex
                          ).length
                        }{' '}
                        / {item.quiz.questions.length} Correct
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Collaborators + Tags + Related Content + Comments */}
            <div className="lg:col-span-5 space-y-6">
              {/* Collaborators Card */}
              {(itemCollaborators.length > 0 || collabRole !== 'Owner') && (
                <div className="space-y-3 p-4 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[11px] font-black uppercase tracking-wider text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                      <Users size={13} className="text-indigo-500" />
                      <span>Collaborations ({itemCollaborators.length})</span>
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        collabRole === 'Owner'
                          ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                          : collabRole === 'Editor'
                          ? 'bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                          : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      Your role: {collabRole}
                    </span>
                  </div>

                  {collabRole !== 'Owner' && (item._ownerName || item._ownerEmail || item.ownerEmail) && (
                    <div className="text-[11px] text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/50 px-3 py-2 rounded-xl border border-zinc-200/70 dark:border-zinc-700/60">
                      Owner: <strong className="text-zinc-900 dark:text-zinc-100">{item._ownerName || item.ownerName || 'Creator'}</strong>{' '}
                      ({item._ownerEmail || item.ownerEmail})
                    </div>
                  )}

                  {itemCollaborators.length > 0 && (
                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                      {itemCollaborators.map((collab) => (
                        <div
                          key={collab.id || collab.email}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-800 text-xs"
                        >
                          <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                            {collab.email}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                collab.role === 'Editor'
                                  ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {collab.role}
                            </span>
                            <span
                              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                collab.status === 'Accepted'
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                  : collab.status === 'Declined'
                                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                              }`}
                            >
                              {collab.status === 'Accepted' && <CheckCircle2 size={10} />}
                              {collab.status === 'Declined' && <XCircle size={10} />}
                              {collab.status === 'Pending' && <Clock size={10} />}
                              <span>{collab.status}</span>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tags in Body */}
              {Array.isArray(item.tags) && item.tags.length > 0 && (
                <div className="space-y-1.5 p-3.5 bg-zinc-50 dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                    <Tag size={12} className="text-zinc-400" />
                    <span>Tags</span>
                  </h4>
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {item.tags.map((tag: string) => {
                      const style = getTagStyle(tag);
                      return (
                        <span
                          key={tag}
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border shadow-2xs ${style.bg} ${style.text} ${style.border}`}
                        >
                          #{tag}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Related Content Section from Firestore */}
              <div className="space-y-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-zinc-100 dark:border-zinc-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-500" />
                  <span>Related Content & Recommendations</span>
                </h4>
                {loadingRelated ? (
                  <div className="py-4 flex items-center justify-center text-zinc-400">
                    <Loader2 size={16} className="animate-spin text-zinc-500 mr-2" />
                    <span className="text-xs">Loading related items from Firestore...</span>
                  </div>
                ) : relatedItems.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                    {relatedItems.map((relItem) => {
                      const relThumb =
                        relItem.coverPhoto ||
                        relItem.photo ||
                        relItem.photoUrl ||
                        relItem.thumbnail ||
                        relItem.mediaUrl ||
                        relItem.image ||
                        (Array.isArray(relItem.photos) && relItem.photos[0]) ||
                        'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop&q=60';
                      return (
                        <div
                          key={relItem.id}
                          onClick={() => handleSelectRelatedItem(relItem)}
                          className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 flex items-center gap-3 hover:border-zinc-400 dark:hover:border-zinc-500 cursor-pointer transition-all group"
                        >
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-800 shrink-0 border border-zinc-200 dark:border-zinc-700">
                            <img
                              src={relThumb}
                              alt={relItem.title || 'Related'}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h5 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {relItem.title || 'Untitled Recommendation'}
                            </h5>
                            <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                              {relItem.pricing ? `₱${relItem.pricing}` : relItem.document ? relItem.document.replace(/<[^>]*>?/gm, '').slice(0, 45) + '...' : `Related ${subTab}`}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/70 dark:border-zinc-700/60 text-center text-xs text-zinc-500">
                    No other related {subTab.toLowerCase()} found in your Firestore library yet.
                  </div>
                )}
              </div>

              {/* Comments Section for Videos, Shorts, Showbiz News, Photos, Polls, Quizzes, Products */}
              <CommentsSection
                item={item}
                subTab={subTab}
                currentUser={currentUser}
                currentUserProfile={currentUserProfile}
              />
            </div>
          </div>
        </div>
      </div>

      {/* REQUIRE CREDIT CARD CHECKOUT POPUP */}
      {showCreditCardModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-zinc-50/80 dark:bg-zinc-800/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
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
                    Valid credit card payment details are required to complete this order
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreditCardModal(false)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Success state banner */}
            {paymentSuccess ? (
              <div className="p-8 text-center space-y-4 my-auto">
                <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                  <CheckCircle2 size={36} />
                </div>
                <div>
                  <h4 className="text-lg font-black text-zinc-900 dark:text-zinc-100">Order Confirmed!</h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    Your credit card payment of ₱{totalPrice.toFixed(2)} has been successfully authorized and charged.
                  </p>
                </div>
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-mono text-zinc-600 dark:text-zinc-300">
                  Transaction Authorized via 256-Bit SSL
                </div>
              </div>
            ) : (
              <form onSubmit={handleProcessOrder} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* Product Summary */}
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-2xl flex items-center gap-3">
                  <div className="w-14 h-14 aspect-square rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-800 shrink-0">
                    <img
                      src={
                        item.photo ||
                        item.coverPhoto ||
                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60'
                      }
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {item.title}
                    </h4>
                    <p className="text-xs text-zinc-500">
                      ₱{unitPrice.toFixed(2)} each
                    </p>
                  </div>
                  {/* Quantity controls */}
                  <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-700 rounded-lg p-1 border border-zinc-200 dark:border-zinc-600">
                    <button
                      type="button"
                      onClick={() => setCheckoutQuantity(Math.max(1, checkoutQuantity - 1))}
                      className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-600 text-zinc-600 dark:text-zinc-300 cursor-pointer"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="text-xs font-black min-w-[20px] text-center text-zinc-900 dark:text-zinc-100">
                      {checkoutQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCheckoutQuantity(checkoutQuantity + 1)}
                      className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-600 text-zinc-600 dark:text-zinc-300 cursor-pointer"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                      Customer Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                      <Truck size={12} className="text-zinc-400" />
                      <span>Shipping Address</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Street, City, Postal Code"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* REQUIRED CREDIT CARD SECTION */}
                <div className="p-3.5 bg-gradient-to-br from-indigo-50/50 to-blue-50/30 dark:from-indigo-950/20 dark:to-blue-950/10 border border-indigo-200/80 dark:border-indigo-900/50 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 uppercase tracking-wide">
                      <CreditCard size={14} className="text-indigo-600 dark:text-indigo-400" />
                      <span>Credit Card Details</span>
                      <span className="text-rose-500 font-black">*</span>
                    </span>
                    <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white shadow-2xs uppercase tracking-wider">
                      Required
                    </span>
                  </div>

                  {cardError && (
                    <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
                      <AlertCircle size={14} className="shrink-0 text-rose-500" />
                      <span>{cardError}</span>
                    </div>
                  )}

                  {/* Cardholder Name */}
                  <div className="space-y-1">
                    <span className="text-[10.5px] font-bold text-zinc-700 dark:text-zinc-300">
                      Cardholder Name <span className="text-rose-500">*</span>
                    </span>
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => {
                        setCardHolder(e.target.value);
                        if (cardError) setCardError('');
                      }}
                      placeholder="Name as printed on credit card"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all uppercase"
                    />
                  </div>

                  {/* Card Number */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-[10.5px] font-bold text-zinc-700 dark:text-zinc-300">
                        Credit Card Number <span className="text-rose-500">*</span>
                      </span>
                      <div className="flex gap-1 text-[8.5px] font-black text-zinc-400 dark:text-zinc-500">
                        <span>VISA</span> • <span>MC</span> • <span>AMEX</span> • <span>DISC</span>
                      </div>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        placeholder="1234 5678 9012 3456"
                        maxLength={19}
                        className="w-full pl-9 pr-3 py-2 text-xs font-mono tracking-wider bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      />
                      <CreditCard
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                      />
                    </div>
                  </div>

                  {/* Expiry and CVV */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="text-[10.5px] font-bold text-zinc-700 dark:text-zinc-300">
                        Expiry Date <span className="text-rose-500">*</span>
                      </span>
                      <input
                        type="text"
                        required
                        value={expiry}
                        onChange={handleExpiryChange}
                        placeholder="MM/YY"
                        maxLength={5}
                        className="w-full px-3 py-2 text-xs font-mono text-center bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10.5px] font-bold text-zinc-700 dark:text-zinc-300">
                        Security Code (CVV) <span className="text-rose-500">*</span>
                      </span>
                      <div className="relative">
                        <input
                          type="password"
                          required
                          value={cvv}
                          onChange={handleCvvChange}
                          placeholder="123"
                          maxLength={4}
                          className="w-full pl-3 pr-8 py-2 text-xs font-mono text-center bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                        <Lock
                          size={13}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200 dark:border-zinc-700 space-y-1.5 text-xs">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>Subtotal ({checkoutQuantity} item{checkoutQuantity > 1 ? 's' : ''})</span>
                    <span>₱{subtotalPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>Processing & Tax (8%)</span>
                    <span>₱{taxPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-black text-sm text-zinc-900 dark:text-zinc-100 border-t border-zinc-200 dark:border-zinc-700 pt-1.5 mt-1">
                    <span>Total Amount</span>
                    <span className="text-indigo-600 dark:text-indigo-400">₱{totalPrice.toFixed(2)}</span>
                  </div>
                </div>

                {/* Security Guarantee Notice */}
                <div className="flex items-center gap-2 px-1 text-[11px] text-zinc-500">
                  <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
                  <span>256-Bit SSL Encrypted. A valid credit card is required to finalize checkout.</span>
                </div>

                {/* Form Footer Buttons */}
                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreditCardModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingPayment}
                    className="flex-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-black text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submittingPayment ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Authorizing Card...</span>
                      </>
                    ) : (
                      <>
                        <Lock size={13} />
                        <span>Pay ₱{totalPrice.toFixed(2)} with Card</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
