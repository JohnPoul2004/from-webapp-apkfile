import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Image as ImageIcon,
  Video,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Film,
  Play,
  ChevronUp,
  ChevronDown,
  Sparkles,
  FileText,
  Type,
  ShoppingBag,
  BarChart3,
  HelpCircle,
  Newspaper,
  Images,
  DollarSign,
  Eye,
  Save,
  Rocket
} from 'lucide-react';
import { collection, addDoc, serverTimestamp, doc, setDoc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import {
  DashboardSection,
  SubTab,
  PageItem,
  EventItem,
  QuotaTierName,
  CollaboratorItem,
  CollaboratorRole,
  CollaborationStatus
} from '../types';
import { QUOTA_TIERS, getQuotaResetDate, isQuotaLimitExceeded } from '../data/quotaTiers';
import DocumentEditor from './DocumentEditor';
import ImageUploadField from './ImageUploadField';
import {
  SectionCard,
  ConfirmActionDialog,
  CollaborationsSection,
  PublishingLocationsSection,
  TagsCustomLabelsSection,
  ContentPreviewModal
} from './ContentFormSections';
import { User as FirebaseUser } from 'firebase/auth';
import { optimizePayloadForFirestore, compressDataUrl } from '../utils/imageHelper';
import {
  handleFirestoreError,
  OperationType,
  isPermissionDeniedError,
  saveLocalItem
} from '../utils/firestoreHelper';
import { getVideoThumbnail, getVideoDomain } from '../utils/videoHelper';
import {
  combinePublishDateTime,
  parseDate,
  formatDateInputString,
  formatTimeInputString
} from '../utils/dateHelper';
import { logActivity } from '../utils/activityLogger';
import {
  MAX_COLLABORATION_INVITES,
  normalizeEmail,
  isValidCollaboratorEmail,
  syncItemCollaborations,
  loadCollaborationInvitesForUser
} from '../utils/collaborationHelper';
import UpgradePlanButton from './UpgradePlanButton';
import { detectDeviceCategory, getSpecsTemplate } from './ProductSpecsList';
import { FirestoreSelectedPhoto } from './SelectOtherPhotoModal';

interface OtherPhotoDraft {
  id: string;
  photo: string;
  title: string;
  description: string;
}

interface PollOptionDraft {
  id: string;
  text: string;
  votes?: number;
}

interface PollQuestionDraft {
  id: string;
  imageUrl: string;
  question: string;
  selectedOptionIndex: number;
  options: PollOptionDraft[];
}

interface QuizQuestionDraft {
  id: string;
  imageUrl: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
}

interface CreateModalProps {
  currentUser: FirebaseUser;
  activeSection: DashboardSection;
  activeSubTab: SubTab;
  itemToEdit?: any;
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
  onClose: () => void;
  onSelectTier?: () => void;
  onSuccess: (message: string) => void;
}

function getCollectionForSubTab(subTab: SubTab): string {
  switch (subTab) {
    case 'Videos':
      return 'videos';
    case 'Shorts':
      return 'shorts';
    case 'Showbiz News':
      return 'showbizNews';
    case 'Photos':
      return 'photos';
    case 'Polls':
      return 'polls';
    case 'Quiz':
    case 'Quizzes':
      return 'quiz';
    case 'Products':
      return 'products';
    default:
      return 'videos';
  }
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNowTimeString(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function buildInitialPollQuestions(item?: any): PollQuestionDraft[] {
  if (Array.isArray(item?.pollQuestions) && item.pollQuestions.length > 0) {
    return item.pollQuestions.map((pq: any, idx: number) => ({
      id: pq.id || `poll-q-${idx + 1}-${Date.now()}`,
      imageUrl: pq.imageUrl || '',
      question: pq.question || '',
      selectedOptionIndex: typeof pq.selectedOptionIndex === 'number' ? pq.selectedOptionIndex : 0,
      options:
        Array.isArray(pq.options) && pq.options.length > 0
          ? pq.options.map((o: any, oIdx: number) => ({
              id: o.id || `opt-${oIdx + 1}`,
              text: typeof o === 'string' ? o : o.text || '',
              votes: typeof o === 'object' ? o.votes ?? 0 : 0
            }))
          : [
              { id: 'opt-1', text: 'Option 1', votes: 0 },
              { id: 'opt-2', text: 'Option 2', votes: 0 }
            ]
    }));
  }

  if (item?.poll) {
    return [
      {
        id: `poll-q-1-${Date.now()}`,
        imageUrl: item.poll.imageUrl || '',
        question: item.poll.question || '',
        selectedOptionIndex:
          typeof item.poll.selectedOptionIndex === 'number' ? item.poll.selectedOptionIndex : 0,
        options:
          Array.isArray(item.poll.options) && item.poll.options.length > 0
            ? item.poll.options.map((o: any, oIdx: number) => ({
                id: o.id || `opt-${oIdx + 1}`,
                text: typeof o === 'string' ? o : o.text || '',
                votes: typeof o === 'object' ? o.votes ?? 0 : 0
              }))
            : [
                { id: 'opt-1', text: 'Option 1', votes: 0 },
                { id: 'opt-2', text: 'Option 2', votes: 0 }
              ]
      }
    ];
  }

  return [
    {
      id: `poll-q-1-${Date.now()}`,
      imageUrl: '',
      question: '',
      selectedOptionIndex: 0,
      options: [
        { id: 'opt-1', text: 'Option 1', votes: 0 },
        { id: 'opt-2', text: 'Option 2', votes: 0 }
      ]
    }
  ];
}

function buildInitialQuizQuestions(item?: any): QuizQuestionDraft[] {
  if (Array.isArray(item?.quiz?.questions) && item.quiz.questions.length > 0) {
    return item.quiz.questions.map((q: any, idx: number) => {
      const opts = Array.isArray(q.options) ? q.options : [];
      return {
        id: q.id || `quiz-q-${idx + 1}-${Date.now()}`,
        imageUrl: q.imageUrl || '',
        question: q.question || '',
        options: [
          opts[0] || '',
          opts[1] || '',
          opts[2] || '',
          opts[3] || ''
        ],
        correctIndex: typeof q.correctIndex === 'number' ? Math.min(3, Math.max(0, q.correctIndex)) : 0
      };
    });
  }

  return [
    {
      id: `quiz-q-1-${Date.now()}`,
      imageUrl: '',
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0
    }
  ];
}

function buildInitialOtherPhotos(item?: any): OtherPhotoDraft[] {
  if (Array.isArray(item?.otherPhoto) && item.otherPhoto.length > 0) {
    return item.otherPhoto.map((p: any, idx: number) => {
      if (typeof p === 'string') {
        return {
          id: `p-${idx + 1}-${Date.now()}`,
          photo: p,
          title: '',
          description: ''
        };
      }
      return {
        id: p.id || `p-${idx + 1}-${Date.now()}`,
        photo: p.photo || '',
        title: p.title || '',
        description: p.description || ''
      };
    });
  }
  return [
    { id: 'p1', photo: '', title: '', description: '' },
    { id: 'p2', photo: '', title: '', description: '' },
    { id: 'p3', photo: '', title: '', description: '' }
  ];
}

function isNonStoragePhotoUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.length < 10) return false;
  if (
    trimmed.startsWith('gs://') ||
    trimmed.includes('firebasestorage.googleapis.com') ||
    trimmed.includes('firebasestorage.app')
  ) {
    return false;
  }
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  );
}

function buildInitialSelectedOtherPhotos(item?: any): FirestoreSelectedPhoto[] {
  if (Array.isArray(item?.selectedOtherPhotos) && item.selectedOtherPhotos.length > 0) {
    return item.selectedOtherPhotos
      .filter((p: any) => p && typeof p === 'object')
      .map((p: any, idx: number) => ({
        id: String(p.id || p.docId || `firestore-photo-${idx + 1}`),
        docId: String(p.docId || ''),
        ...(p.collectionName ? { collectionName: String(p.collectionName) } : {}),
        url: isNonStoragePhotoUrl(p.url) ? p.url : '',
        title: String(p.title || 'Selected Firestore Photo'),
        ...(p.description ? { description: String(p.description) } : {}),
        ...(p.source ? { source: String(p.source) } : {}),
        ...(p.createdAt ? { createdAt: String(p.createdAt) } : {})
      }));
  }
  return [];
}

async function resolveMissingSelectedPhotoUrls(
  photos: FirestoreSelectedPhoto[],
  ownerUid: string
): Promise<FirestoreSelectedPhoto[]> {
  if (!ownerUid || photos.length === 0) return photos;
  const needsResolution = photos.some((p) => !p.url && p.docId);
  if (!needsResolution) return photos;

  const docCache = new Map<string, any>();
  return Promise.all(
    photos.map(async (p) => {
      if (p.url || !p.docId) return p;
      const colName = p.collectionName || 'photos';
      const cacheKey = `${colName}:${p.docId}`;
      try {
        let data = docCache.get(cacheKey);
        if (!data) {
          const snap = await getDoc(doc(db, 'users', ownerUid, colName, p.docId));
          if (snap.exists()) {
            data = snap.data();
            docCache.set(cacheKey, data);
          }
        }
        if (!data) return p;

        let resolvedUrl = '';
        if (colName === 'ai_images') {
          resolvedUrl = data.url || data.imageUrl || '';
        } else if (colName === 'embedHubPhotos') {
          resolvedUrl = data.otherPhotoUrl || data.url || data.photo || '';
        } else {
          if (p.id.includes('_other_')) {
            const suffix = p.id.split('_other_')[1];
            const arrays = [data.otherPhoto, data.otherPhotos, data.photos];
            for (const arr of arrays) {
              if (!Array.isArray(arr)) continue;
              const found = arr.find(
                (op: any, idx: number) => String(op?.id ?? idx) === suffix
              );
              if (found) {
                resolvedUrl =
                  typeof found === 'object' && found !== null
                    ? found.photo || found.url || found.imageUrl || found.src || ''
                    : String(found || '');
                if (resolvedUrl) break;
              }
            }
          }
          if (!resolvedUrl) {
            resolvedUrl = data.photoUrl || data.imageUrl || data.photo || data.coverPhoto || '';
          }
        }

        return {
          ...p,
          url: isNonStoragePhotoUrl(resolvedUrl) ? resolvedUrl : p.url
        };
      } catch {
        return p;
      }
    })
  );
}

export default function CreateModal({
  currentUser,
  activeSection,
  activeSubTab,
  itemToEdit,
  quotaCounts,
  activeTier,
  onClose,
  onSelectTier,
  onSuccess
}: CreateModalProps) {
  const currentConfig = QUOTA_TIERS[activeTier || 'Free'] || QUOTA_TIERS.Free;
  const isEditing = Boolean(itemToEdit);
  const [selectedModel, setSelectedModel] = useState('gemini-3.8-flash');

  const MODELS = [
    { name: 'Gemini 3.8 Flash', id: 'gemini-3.8-flash' },
    { name: 'Gemini 3.7 Flash', id: 'gemini-3.7-flash' },
    { name: 'Gemini 3.6 Flash', id: 'gemini-3.6-flash' },
    { name: 'Gemini 3.5 Flash', id: 'gemini-3.5-flash' },
    { name: 'Gemini 3.5 Flash Lite', id: 'gemini-3.5-flash-lite' },
    { name: 'Gemini 3.1 Flash Lite', id: 'gemini-3.1-flash-lite' },
    { name: 'Gemini 3 Flash Preview', id: 'gemini-3-flash-preview' },
    { name: 'Gemini Flash Latest', id: 'gemini-flash-latest' },
    { name: 'Gemini Flash-Lite Latest', id: 'gemini-flash-lite-latest' }
  ];

  // Shared core state
  const [title, setTitle] = useState<string>(itemToEdit?.title || '');
  const [documentContent, setDocumentContent] = useState<string>(
    itemToEdit?.document || itemToEdit?.description || ''
  );
  const [videoUrl, setVideoUrl] = useState(itemToEdit?.videoUrl || '');
  const [coverPhoto, setCoverPhoto] = useState(
    itemToEdit?.coverPhoto || itemToEdit?.photo || itemToEdit?.photoUrl || ''
  );
  const [selectedOtherPhotos, setSelectedOtherPhotos] = useState<FirestoreSelectedPhoto[]>(() =>
    buildInitialSelectedOtherPhotos(itemToEdit)
  );

  // Publishing & Locations
  const existingItemDate = parseDate(
    itemToEdit?.publishedAt || itemToEdit?.createdAt || itemToEdit?.date
  );
  const defaultPublishDate =
    itemToEdit?.publishDate ||
    (existingItemDate ? formatDateInputString(existingItemDate) : getTodayDateString());
  const defaultPublishTime =
    itemToEdit?.publishTime ||
    (existingItemDate ? formatTimeInputString(existingItemDate) : getNowTimeString());

  const [publishDate, setPublishDate] = useState(defaultPublishDate);
  const [publishTime, setPublishTime] = useState(defaultPublishTime);
  const initialPublishDateRef = useRef(defaultPublishDate);
  const initialPublishTimeRef = useRef(defaultPublishTime);
  const [visibility, setVisibility] = useState<string>(
    !itemToEdit?.visibility || itemToEdit.visibility === 'Published'
      ? 'Public'
      : itemToEdit.visibility
  );
  const [publicationStatus, setPublicationStatus] = useState<'Published' | 'Draft'>(
    itemToEdit?.publicationStatus === 'Draft' ? 'Draft' : 'Published'
  );
  const [pageLocation, setPageLocation] = useState<string>(
    itemToEdit?.pageLocation || 'None / General'
  );
  const [eventLocation, setEventLocation] = useState<string>(
    itemToEdit?.eventLocation || 'None / General'
  );

  // Tags & Custom Labels
  const [tags, setTags] = useState<string[]>(
    Array.isArray(itemToEdit?.tags) ? itemToEdit.tags : []
  );
  const [customLabels, setCustomLabels] = useState<string[]>(
    Array.isArray(itemToEdit?.customLabels) ? itemToEdit.customLabels : []
  );
  const [existingUserTags, setExistingUserTags] = useState<string[]>([]);
  const [userPagesList, setUserPagesList] = useState<PageItem[]>([]);
  const [userEventsList, setUserEventsList] = useState<EventItem[]>([]);

  // Products Pricing state
  const [productPrice, setProductPrice] = useState<string>(
    itemToEdit?.price !== undefined && itemToEdit?.price !== null
      ? String(itemToEdit.price)
      : itemToEdit?.pricing
      ? String(itemToEdit.pricing).replace(/[^0-9.]/g, '')
      : ''
  );
  const [productOriginalPrice, setProductOriginalPrice] = useState<string>(
    itemToEdit?.originalPrice !== undefined && itemToEdit?.originalPrice !== null
      ? String(itemToEdit.originalPrice)
      : ''
  );
  const [productDiscount, setProductDiscount] = useState<string>(itemToEdit?.discount || '');
  const [productCurrency, setProductCurrency] = useState<string>(itemToEdit?.currency || 'PHP');
  const [productStockStatus, setProductStockStatus] = useState<
    'In Stock' | 'Low Stock' | 'Out of Stock' | 'Pre-Order'
  >(itemToEdit?.stockStatus || 'In Stock');

  // Photos Gallery state
  const [otherPhotos, setOtherPhotos] = useState<OtherPhotoDraft[]>(() =>
    buildInitialOtherPhotos(itemToEdit)
  );
  const [isGeneratingPhoto, setIsGeneratingPhoto] = useState<number | null>(null);

  // Polls Builder state
  const [pollQuestions, setPollQuestions] = useState<PollQuestionDraft[]>(() =>
    buildInitialPollQuestions(itemToEdit)
  );

  // Quiz Builder state
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestionDraft[]>(() =>
    buildInitialQuizQuestions(itemToEdit)
  );

  // UI & Validation state
  const [saving, setSaving] = useState(false);
  const [hydratingEdit, setHydratingEdit] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Confirmation Dialog state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Collaborations state
  const targetOwnerUid = itemToEdit?._ownerUid || itemToEdit?.ownerUid || currentUser.uid;
  const targetOwnerEmail =
    itemToEdit?._ownerEmail || itemToEdit?.ownerEmail || currentUser.email || '';
  const targetOwnerName =
    itemToEdit?._ownerName ||
    itemToEdit?.ownerName ||
    currentUser.displayName ||
    currentUser.email?.split('@')[0] ||
    'Creator';
  const isOwnerUser = !isEditing || targetOwnerUid === currentUser.uid;
  const editingRole: 'Owner' | CollaboratorRole = isOwnerUser
    ? 'Owner'
    : itemToEdit?._collabRole || 'Editor';

  const [collaborators, setCollaborators] = useState<CollaboratorItem[]>(() =>
    Array.isArray(itemToEdit?.collaborators) ? itemToEdit.collaborators : []
  );
  const [collabEmailInput, setCollabEmailInput] = useState('');
  const [collabRoleInput, setCollabRoleInput] = useState<CollaboratorRole>('Editor');
  const [collabError, setCollabError] = useState('');
  const [collabStatusFilter, setCollabStatusFilter] = useState<'All' | CollaborationStatus>('All');
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);
  const [otherPendingEmailInvitesCount, setOtherPendingEmailInvitesCount] = useState(0);

  // Hydrate latest Firestore data when editing
  useEffect(() => {
    if (!isEditing || !itemToEdit?.id || itemToEdit?.isLocalOnly) return;
    let active = true;
    const colName = getCollectionForSubTab(activeSubTab);

    const hydrateFromFirestore = async () => {
      setHydratingEdit(true);
      try {
        const snap = await getDoc(doc(db, 'users', targetOwnerUid, colName, itemToEdit.id));
        if (!active || !snap.exists()) return;
        const fresh = { id: snap.id, ...snap.data() } as any;

        if (fresh.title !== undefined) setTitle(fresh.title || '');
        if (fresh.document !== undefined || fresh.description !== undefined) {
          setDocumentContent(fresh.document ?? fresh.description ?? '');
        }
        if (fresh.videoUrl !== undefined) setVideoUrl(fresh.videoUrl || '');
        if (fresh.coverPhoto !== undefined || fresh.photo !== undefined || fresh.photoUrl !== undefined) {
          setCoverPhoto(fresh.coverPhoto || fresh.photo || fresh.photoUrl || '');
        }
        if (Array.isArray(fresh.selectedOtherPhotos)) {
          const parsedSelected = buildInitialSelectedOtherPhotos(fresh);
          const resolvedSelected = await resolveMissingSelectedPhotoUrls(parsedSelected, targetOwnerUid);
          if (active) {
            setSelectedOtherPhotos(resolvedSelected);
          }
        }
        const freshDate = parseDate(fresh.publishedAt || fresh.createdAt || fresh.date);
        const resolvedPublishDate =
          fresh.publishDate || (freshDate ? formatDateInputString(freshDate) : undefined);
        const resolvedPublishTime =
          fresh.publishTime || (freshDate ? formatTimeInputString(freshDate) : undefined);
        if (resolvedPublishDate) {
          setPublishDate(resolvedPublishDate);
          initialPublishDateRef.current = resolvedPublishDate;
        }
        if (resolvedPublishTime) {
          setPublishTime(resolvedPublishTime);
          initialPublishTimeRef.current = resolvedPublishTime;
        }
        if (fresh.visibility) {
          setVisibility(fresh.visibility === 'Published' ? 'Public' : fresh.visibility);
        }
        if (fresh.publicationStatus === 'Draft' || fresh.publicationStatus === 'Published') {
          setPublicationStatus(fresh.publicationStatus);
        }
        setPageLocation(fresh.pageLocation || 'None / General');
        setEventLocation(fresh.eventLocation || 'None / General');
        if (Array.isArray(fresh.tags)) setTags(fresh.tags);
        if (Array.isArray(fresh.customLabels)) setCustomLabels(fresh.customLabels);
        if (Array.isArray(fresh.collaborators)) setCollaborators(fresh.collaborators);

        if (activeSubTab === 'Photos') {
          setOtherPhotos(buildInitialOtherPhotos(fresh));
        } else if (activeSubTab === 'Polls') {
          setPollQuestions(buildInitialPollQuestions(fresh));
        } else if (activeSubTab === 'Quizzes' || activeSubTab === 'Quiz') {
          setQuizQuestions(buildInitialQuizQuestions(fresh));
        } else if (activeSubTab === 'Products') {
          if (fresh.price !== undefined && fresh.price !== null) {
            setProductPrice(String(fresh.price));
          } else if (fresh.pricing) {
            setProductPrice(String(fresh.pricing).replace(/[^0-9.]/g, ''));
          }
          if (fresh.originalPrice !== undefined && fresh.originalPrice !== null) {
            setProductOriginalPrice(String(fresh.originalPrice));
          }
          if (fresh.discount) setProductDiscount(fresh.discount);
          if (fresh.currency) setProductCurrency(fresh.currency);
          if (fresh.stockStatus) setProductStockStatus(fresh.stockStatus);
        }
      } catch (err) {
        console.warn('Edit hydration notice:', err);
      } finally {
        if (active) setHydratingEdit(false);
      }
    };

    hydrateFromFirestore();
    return () => {
      active = false;
    };
  }, [isEditing, itemToEdit?.id, itemToEdit?.isLocalOnly, activeSubTab, targetOwnerUid]);

  // Sync collaboration responses
  useEffect(() => {
    let mounted = true;
    const syncCollabResponses = async () => {
      try {
        const { sent } = await loadCollaborationInvitesForUser(
          targetOwnerUid,
          targetOwnerEmail
        );
        if (!mounted) return;

        const otherPending = sent.filter(
          (inv) =>
            inv.status === 'Pending' &&
            (!isEditing || !itemToEdit?.id || inv.itemId !== itemToEdit.id)
        ).length;
        setOtherPendingEmailInvitesCount(otherPending);

        if (!isEditing || !itemToEdit?.id) return;

        const matchingByEmail = new Map<string, { status: CollaborationStatus; respondedAt?: string }>();
        sent.forEach((inv) => {
          if (inv.itemId === itemToEdit.id) {
            matchingByEmail.set(normalizeEmail(inv.collaboratorEmail), {
              status: inv.status,
              respondedAt: inv.respondedAt
            });
          }
        });
        if (matchingByEmail.size === 0) return;
        setCollaborators((prev) =>
          prev.map((c) => {
            const live = matchingByEmail.get(normalizeEmail(c.email));
            if (!live) return c;
            if (live.status !== c.status || live.respondedAt !== c.respondedAt) {
              return {
                ...c,
                status: live.status,
                respondedAt: live.respondedAt || c.respondedAt
              };
            }
            return c;
          })
        );
      } catch {}
    };

    syncCollabResponses();
    const onCollabsUpdated = () => syncCollabResponses();
    window.addEventListener('collaborations_updated', onCollabsUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('collaborations_updated', onCollabsUpdated);
    };
  }, [isEditing, itemToEdit?.id, targetOwnerUid, targetOwnerEmail]);

  // Fetch user pages, events & tag suggestions
  useEffect(() => {
    if (!currentUser) return;
    const fetchLocations = async () => {
      try {
        const pagesSnap = await getDocs(collection(db, 'users', currentUser.uid, 'pages'));
        setUserPagesList(pagesSnap.docs.map((d) => ({ id: d.id, ...d.data() } as PageItem)));
      } catch {
        try {
          const raw = localStorage.getItem(`dmm_local_pages_${currentUser.uid}`);
          if (raw) setUserPagesList(JSON.parse(raw));
        } catch {}
      }

      try {
        const eventsSnap = await getDocs(collection(db, 'users', currentUser.uid, 'events'));
        setUserEventsList(eventsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as EventItem)));
      } catch {
        try {
          const raw = localStorage.getItem(`dmm_local_events_${currentUser.uid}`);
          if (raw) setUserEventsList(JSON.parse(raw));
        } catch {}
      }

      try {
        const collected = new Set<string>();
        const collectionsToCheck = ['videos', 'shorts', 'showbizNews', 'photos', 'polls', 'quiz', 'products'];
        for (const col of collectionsToCheck) {
          const raw = localStorage.getItem(`dmm_local_${col}_${currentUser.uid}`);
          if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list)) {
              list.forEach((it) => {
                if (Array.isArray(it.tags)) it.tags.forEach((t: string) => collected.add(t));
              });
            }
          }
        }
        setExistingUserTags(Array.from(collected));
      } catch {}
    };
    fetchLocations();
  }, [currentUser?.uid]);

  const currentPendingEmailInvitesCount = collaborators.filter(
    (c) => c.status === 'Pending'
  ).length;
  const totalPendingEmailInvitesCount =
    otherPendingEmailInvitesCount + currentPendingEmailInvitesCount;
  const isEmailInvitesLimitReached =
    totalPendingEmailInvitesCount >= MAX_COLLABORATION_INVITES;

  // Collaboration Handlers
  const handleAddCollaborator = () => {
    setCollabError('');
    if (isEmailInvitesLimitReached) {
      setCollabError(
        `Limit of ${MAX_COLLABORATION_INVITES} pending collaboration email invites reached.`
      );
      return;
    }
    const cleanEmail = normalizeEmail(collabEmailInput);
    if (!cleanEmail) {
      setCollabError('Please enter a collaborator email address.');
      return;
    }
    if (!isValidCollaboratorEmail(cleanEmail)) {
      setCollabError('Please enter a valid email address (e.g. name@example.com).');
      return;
    }
    if (targetOwnerEmail && cleanEmail === normalizeEmail(targetOwnerEmail)) {
      setCollabError('You are already the owner of this content.');
      return;
    }
    const existingCollab = collaborators.find((c) => normalizeEmail(c.email) === cleanEmail);
    if (existingCollab) {
      if (existingCollab.status === 'Accepted') {
        setCollabError('This collaborator has already accepted the collaboration.');
      } else if (existingCollab.status === 'Declined') {
        setCollabError('This collaborator declined. Use Re-invite to send a fresh invite.');
      } else {
        setCollabError('This email already has a pending collaboration invite.');
      }
      return;
    }

    const newCollab: CollaboratorItem = {
      id: `collab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      role: collabRoleInput,
      status: 'Pending',
      invitedAt: new Date().toISOString(),
      invitedByUid: currentUser.uid,
      invitedByEmail: currentUser.email || '',
      invitedByName: currentUser.displayName || currentUser.email?.split('@')[0] || 'Creator'
    };

    setCollaborators((prev) => [...prev, newCollab]);
    setCollabEmailInput('');
  };

  const handleChangeCollaboratorRole = (id: string, nextRole: CollaboratorRole) => {
    setCollaborators((prev) => prev.map((c) => (c.id === id ? { ...c, role: nextRole } : c)));
  };

  const handleRevokeCollaborator = (id: string) => {
    setCollabError('');
    const respondedAt = new Date().toISOString();
    setCollaborators((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'Declined', respondedAt } : c))
    );
  };

  const handleResetCollaboratorPending = (id: string) => {
    setCollabError('');
    if (isEmailInvitesLimitReached) {
      setCollabError(
        `Cannot re-invite: ${MAX_COLLABORATION_INVITES} pending email invites limit reached.`
      );
      return;
    }
    setCollaborators((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: 'Pending', invitedAt: new Date().toISOString(), respondedAt: undefined }
          : c
      )
    );
  };

  const handleCopyInviteSummary = (collab: CollaboratorItem) => {
    const summaryText = `You are invited as ${collab.role} on "${
      title.trim() || 'Untitled Content'
    }" (${activeSection} · ${activeSubTab}) by ${targetOwnerName} (${targetOwnerEmail}). Open the app and check Collaboration Emails to Accept or Decline.`;
    navigator.clipboard?.writeText(summaryText).then(() => {
      setCopiedInviteId(collab.id);
      setTimeout(() => setCopiedInviteId(null), 2000);
    });
  };

  // Photos Gallery helpers
  const movePhoto = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= otherPhotos.length) return;
    const updated = [...otherPhotos];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    setOtherPhotos(updated);
  };

  const handleGeneratePhotoDescription = async (index: number) => {
    const item = otherPhotos[index];
    if (!item.title.trim()) {
      setError(`Please provide a title for photo ${index + 1} of ${otherPhotos.length} first.`);
      return;
    }
    setIsGeneratingPhoto(index);
    setError('');
    try {
      const response = await fetch('/api/gemini/generate-short-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: item.title, model: selectedModel })
      });
      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null;
      if (!response.ok || !data?.text) {
        throw new Error(data?.error || 'Failed to generate description');
      }
      setOtherPhotos((prev) =>
        prev.map((p, i) => (i === index ? { ...p, description: data.text } : p))
      );
    } catch (err: any) {
      setError(err?.message || 'Unable to generate description right now.');
    } finally {
      setIsGeneratingPhoto(null);
    }
  };

  // Polls Builder helpers
  const movePollQuestion = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= pollQuestions.length) return;
    setPollQuestions((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  const movePollOption = (qIndex: number, fromOpt: number, toOpt: number) => {
    setPollQuestions((prev) =>
      prev.map((pq, idx) => {
        if (idx !== qIndex) return pq;
        if (toOpt < 0 || toOpt >= pq.options.length) return pq;
        const nextOpts = [...pq.options];
        const [moved] = nextOpts.splice(fromOpt, 1);
        nextOpts.splice(toOpt, 0, moved);
        let nextSelected = pq.selectedOptionIndex;
        if (pq.selectedOptionIndex === fromOpt) nextSelected = toOpt;
        else if (pq.selectedOptionIndex === toOpt) nextSelected = fromOpt;
        return { ...pq, options: nextOpts, selectedOptionIndex: nextSelected };
      })
    );
  };

  // Quiz Builder helpers
  const moveQuizQuestion = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= quizQuestions.length) return;
    setQuizQuestions((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  // Calculated discount percentage preview for Products
  const computedSavingsBadge = useMemo(() => {
    const sale = parseFloat(productPrice);
    const orig = parseFloat(productOriginalPrice);
    if (!Number.isFinite(sale) || !Number.isFinite(orig) || orig <= sale || orig <= 0) {
      return '';
    }
    const pct = Math.round(((orig - sale) / orig) * 100);
    return `${pct}% OFF`;
  }, [productPrice, productOriginalPrice]);

  // Detected device category for Products Document Content helper
  const detectedDeviceType = useMemo(() => {
    if (activeSubTab !== 'Products') return null;
    return detectDeviceCategory({ title, tags });
  }, [activeSubTab, title, tags]);

  const handleInsertDeviceSpecsTemplate = () => {
    if (!detectedDeviceType) return;
    const template = getSpecsTemplate(detectedDeviceType);
    if (!template) return;
    setDocumentContent((prev: string) => (prev.trim() ? `${prev.trim()}\n\n${template}` : template));
  };

  const getItemLabel = (tab: SubTab): string => {
    switch (tab) {
      case 'Videos':
        return 'Video';
      case 'Shorts':
        return 'Shorts';
      case 'Showbiz News':
        return 'Showbiz News';
      case 'Photos':
        return 'Photos';
      case 'Polls':
        return 'Polls';
      case 'Quiz':
      case 'Quizzes':
        return 'Quiz';
      case 'Products':
        return 'Product';
      default:
        return tab;
    }
  };

  const currentItemLabel = getItemLabel(activeSubTab);

  const getModalTitle = () => {
    const actionPrefix = isEditing ? 'Edit' : 'Create';
    return `${actionPrefix} ${currentItemLabel}`;
  };

  const getHeaderIcon = () => {
    switch (activeSubTab) {
      case 'Videos':
        return <Video size={18} />;
      case 'Shorts':
        return <Film size={18} />;
      case 'Showbiz News':
        return <Newspaper size={18} />;
      case 'Photos':
        return <Images size={18} />;
      case 'Polls':
        return <BarChart3 size={18} />;
      case 'Quiz':
      case 'Quizzes':
        return <HelpCircle size={18} />;
      case 'Products':
        return <ShoppingBag size={18} />;
      default:
        return <FileText size={18} />;
    }
  };

  const ensureUserProfile = async () => {
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          fullName: currentUser.displayName || 'User',
          username: currentUser.email?.split('@')[0] || 'user',
          email: currentUser.email || '',
          quota: 100,
          createdAt: serverTimestamp()
        });
      }
    } catch (e) {
      console.warn('User profile sync error:', e);
    }
  };

  const validateForm = (): boolean => {
    const errs: Record<string, string> = {};

    if ((activeSubTab === 'Videos' || activeSubTab === 'Shorts') && !videoUrl.trim()) {
      errs.videoUrl =
        activeSubTab === 'Shorts'
          ? 'Please enter a Short Video URL.'
          : 'Please enter a Video URL.';
    }

    if (!title.trim()) {
      errs.title = 'Title is required.';
    }

    if (activeSubTab === 'Products') {
      const parsedPrice = parseFloat(productPrice);
      if (!productPrice.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
        errs.productPrice = 'Please enter a valid product price (0 or greater).';
      }
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setError(Object.values(errs)[0]);
      return false;
    }
    setError('');
    return true;
  };

  const executeSave = async (statusOverride?: 'Published' | 'Draft') => {
    if (saving) return;
    if (!validateForm()) return;

    const finalPublicationStatus = statusOverride || publicationStatus;
    if (statusOverride) {
      setPublicationStatus(statusOverride);
    }

    // Quota verification when creating new content
    if (!isEditing) {
      const getCategoryKey = (
        subTab: string
      ): 'videos' | 'news' | 'photos' | 'polls' | 'quiz' | 'shorts' | 'products' => {
        if (subTab === 'Videos') return 'videos';
        if (subTab === 'Showbiz News' || subTab === 'News') return 'news';
        if (subTab === 'Photos') return 'photos';
        if (subTab === 'Polls') return 'polls';
        if (subTab === 'Quiz' || subTab === 'Quizzes') return 'quiz';
        if (subTab === 'Shorts') return 'shorts';
        if (subTab === 'Products') return 'products';
        return 'videos';
      };
      const catKey = getCategoryKey(activeSubTab);
      if (isQuotaLimitExceeded(quotaCounts, activeTier, catKey)) {
        const resetDate = getQuotaResetDate();
        const formattedDate = resetDate.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
        setError(
          `Quota Limit Exceeded. Please upgrade your plan or wait until ${formattedDate}.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      await ensureUserProfile();

      const colName = getCollectionForSubTab(activeSubTab);
      let payload: any = {};

      if (activeSubTab === 'Videos') {
        const detectedThumbnail = getVideoThumbnail(videoUrl.trim(), coverPhoto.trim());
        payload = {
          videoUrl: videoUrl.trim(),
          coverPhoto: detectedThumbnail || coverPhoto.trim() || '',
          title: title.trim(),
          document: documentContent,
          section: activeSection,
          createdAt: itemToEdit?.createdAt || serverTimestamp()
        };
      } else if (activeSubTab === 'Shorts') {
        const detectedThumbnail = getVideoThumbnail(videoUrl.trim(), coverPhoto.trim());
        payload = {
          videoUrl: videoUrl.trim(),
          coverPhoto: detectedThumbnail || coverPhoto.trim() || '',
          title: title.trim(),
          description: documentContent,
          document: documentContent,
          section: activeSection,
          createdAt: itemToEdit?.createdAt || serverTimestamp()
        };
      } else if (activeSubTab === 'Showbiz News') {
        payload = {
          coverPhoto:
            coverPhoto.trim() ||
            'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=60',
          title: title.trim(),
          document: documentContent,
          section: activeSection,
          createdAt: itemToEdit?.createdAt || serverTimestamp()
        };
      } else if (activeSubTab === 'Photos') {
        const validOther = otherPhotos
          .filter((p) => p.photo.trim() || p.title.trim() || p.description.trim())
          .map((p) => ({
            id: p.id,
            photo: p.photo.trim(),
            title: p.title.trim(),
            description: p.description.trim()
          }));
        const finalCover =
          coverPhoto.trim() ||
          validOther.find((p) => p.photo)?.photo ||
          'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&auto=format&fit=crop&q=60';

        payload = {
          coverPhoto: finalCover,
          title: title.trim(),
          document: documentContent,
          otherPhoto:
            validOther.length > 0
              ? validOther
              : [{ id: 'p1', photo: finalCover, title: title.trim(), description: '' }],
          section: activeSection,
          createdAt: itemToEdit?.createdAt || serverTimestamp()
        };
      } else if (activeSubTab === 'Polls') {
        const normalizedPolls = pollQuestions.map((pq, qIdx) => {
          const cleanOptions = pq.options
            .map((o, oIdx) => ({
              id: o.id || `opt-${oIdx + 1}`,
              text: o.text.trim() || `Option ${oIdx + 1}`,
              votes: o.votes ?? 0
            }));
          return {
            id: pq.id || `poll-q-${qIdx + 1}`,
            imageUrl: pq.imageUrl.trim(),
            question: pq.question.trim() || (qIdx === 0 ? title.trim() : `Poll Question ${qIdx + 1}`),
            selectedOptionIndex: pq.selectedOptionIndex,
            options:
              cleanOptions.length >= 2
                ? cleanOptions
                : [
                    { id: 'opt-1', text: 'Yes', votes: 0 },
                    { id: 'opt-2', text: 'No', votes: 0 }
                  ]
          };
        });

        const firstPoll = normalizedPolls[0];
        payload = {
          coverPhoto:
            coverPhoto.trim() ||
            firstPoll?.imageUrl ||
            'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800&auto=format&fit=crop&q=60',
          title: title.trim(),
          document: documentContent,
          poll: {
            question: firstPoll?.question || title.trim(),
            imageUrl: firstPoll?.imageUrl || '',
            selectedOptionIndex: firstPoll?.selectedOptionIndex ?? 0,
            options: firstPoll?.options || [
              { id: 'opt-1', text: 'Yes', votes: 0 },
              { id: 'opt-2', text: 'No', votes: 0 }
            ]
          },
          pollQuestions: normalizedPolls,
          section: activeSection,
          createdAt: itemToEdit?.createdAt || serverTimestamp()
        };
      } else if (activeSubTab === 'Quizzes' || activeSubTab === 'Quiz') {
        payload = {
          coverPhoto:
            coverPhoto.trim() ||
            quizQuestions.find((q) => q.imageUrl.trim())?.imageUrl.trim() ||
            'https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?w=800&auto=format&fit=crop&q=60',
          title: title.trim(),
          document: documentContent,
          quiz: {
            title: title.trim(),
            questions: quizQuestions.map((q, idx) => ({
              id: q.id || `q-${idx + 1}`,
              imageUrl: q.imageUrl.trim(),
              question: q.question.trim() || `Question ${idx + 1}`,
              options: q.options.map((o, oIdx) => o.trim() || `Answer ${oIdx + 1}`),
              correctIndex: q.correctIndex
            }))
          },
          section: activeSection,
          createdAt: itemToEdit?.createdAt || serverTimestamp()
        };
      } else if (activeSubTab === 'Products') {
        const numericPrice = parseFloat(productPrice);
        const numericOriginal = parseFloat(productOriginalPrice);
        const formattedPricing = Number.isFinite(numericPrice)
          ? numericPrice.toLocaleString('en-US', {
              minimumFractionDigits: numericPrice % 1 === 0 ? 0 : 2,
              maximumFractionDigits: 2
            })
          : productPrice.trim();

        payload = {
          photo:
            coverPhoto.trim() ||
            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60',
          coverPhoto: coverPhoto.trim() || '',
          title: title.trim(),
          description: documentContent,
          document: documentContent,
          pricing: formattedPricing,
          price: Number.isFinite(numericPrice) ? numericPrice : 0,
          originalPrice:
            productOriginalPrice.trim() && Number.isFinite(numericOriginal)
              ? numericOriginal
              : undefined,
          discount: productDiscount.trim() || computedSavingsBadge || undefined,
          currency: productCurrency,
          stockStatus: productStockStatus,
          section: activeSection,
          createdAt: itemToEdit?.createdAt || serverTimestamp()
        };
      }

      // Attach shared metadata
      payload.publishDate = publishDate;
      payload.publishTime = publishTime;
      const didChangeSchedule =
        publishDate !== initialPublishDateRef.current ||
        publishTime !== initialPublishTimeRef.current;

      if (!isEditing) {
        if (didChangeSchedule) {
          const customPublished = combinePublishDateTime(publishDate, publishTime);
          payload.publishedAt = customPublished
            ? customPublished.toISOString()
            : new Date().toISOString();
        } else if (finalPublicationStatus === 'Published') {
          payload.publishedAt = new Date().toISOString();
        }
      } else {
        if (didChangeSchedule) {
          const customPublished = combinePublishDateTime(publishDate, publishTime);
          if (customPublished) {
            payload.publishedAt = customPublished.toISOString();
          }
        } else if (
          itemToEdit?.publicationStatus === 'Draft' &&
          finalPublicationStatus === 'Published'
        ) {
          payload.publishedAt = new Date().toISOString();
        } else if (itemToEdit?.publishedAt) {
          payload.publishedAt = itemToEdit.publishedAt;
        }
      }

      payload.visibility = visibility;
      payload.publicationStatus = finalPublicationStatus;
      payload.pageLocation = pageLocation === 'None / General' ? '' : pageLocation;
      payload.eventLocation = eventLocation === 'None / General' ? '' : eventLocation;
      payload.tags = tags;
      payload.customLabels = customLabels;
      payload.collaborators = collaborators;
      payload.ownerUid = targetOwnerUid;
      payload.ownerEmail = normalizeEmail(targetOwnerEmail);
      payload.ownerName = targetOwnerName;
      if (selectedOtherPhotos.length > 0) {
        payload.selectedOtherPhotos = selectedOtherPhotos.map((p) => ({
          id: p.id,
          docId: p.docId || '',
          ...(p.collectionName ? { collectionName: p.collectionName } : {}),
          url: isNonStoragePhotoUrl(p.url) ? p.url : '',
          title: p.title || 'Selected Firestore Photo',
          ...(p.description ? { description: p.description } : {}),
          ...(p.source ? { source: p.source } : {}),
          ...(p.createdAt ? { createdAt: p.createdAt } : {})
        }));
        payload.selectedOtherPhotoIds = Array.from(
          new Set(selectedOtherPhotos.map((p) => p.docId).filter(Boolean))
        );
      } else {
        payload.selectedOtherPhotos = [];
        payload.selectedOtherPhotoIds = [];
      }

      let safePayload = await optimizePayloadForFirestore(payload);

      let savedCloud = false;
      let savedItemId: string = isEditing ? itemToEdit.id : '';
      const targetPath = isEditing
        ? `users/${targetOwnerUid}/${colName}/${itemToEdit.id}`
        : `users/${targetOwnerUid}/${colName}`;

      try {
        if (isEditing) {
          const docRef = doc(db, 'users', targetOwnerUid, colName, itemToEdit.id);
          await setDoc(docRef, { ...safePayload, updatedAt: serverTimestamp() }, { merge: true });
          savedCloud = true;
          savedItemId = itemToEdit.id;
          saveLocalItem(targetOwnerUid, colName, {
            ...itemToEdit,
            ...safePayload,
            updatedAt: new Date().toISOString()
          });
        } else {
          const colRef = collection(db, 'users', targetOwnerUid, colName);
          const createdRef = await addDoc(colRef, safePayload);
          savedCloud = true;
          savedItemId = createdRef.id;
        }
      } catch (cloudErr: any) {
        const isSizeError =
          cloudErr?.message?.includes('exceeds the maximum allowed size') ||
          cloudErr?.message?.includes('size') ||
          cloudErr?.code === 'invalid-argument';

        if (isSizeError) {
          try {
            if (safePayload.coverPhoto && safePayload.coverPhoto.startsWith('data:image/')) {
              safePayload.coverPhoto = await compressDataUrl(
                safePayload.coverPhoto,
                480,
                480,
                0.5,
                45000
              );
            }
            if (safePayload.photo && safePayload.photo.startsWith('data:image/')) {
              safePayload.photo = await compressDataUrl(safePayload.photo, 480, 480, 0.5, 45000);
            }
            if (Array.isArray(safePayload.otherPhoto)) {
              safePayload.otherPhoto = await Promise.all(
                safePayload.otherPhoto.map(async (p: any) => {
                  if (p?.photo && p.photo.startsWith('data:image/')) {
                    const compressed = await compressDataUrl(p.photo, 480, 480, 0.45, 40000);
                    return { ...p, photo: compressed };
                  }
                  return p;
                })
              );
            }
            if (Array.isArray(safePayload.selectedOtherPhotos)) {
              safePayload.selectedOtherPhotos = safePayload.selectedOtherPhotos.map((p: any) =>
                p?.url && typeof p.url === 'string' && p.url.startsWith('data:image/')
                  ? { ...p, url: '' }
                  : p
              );
            }

            if (isEditing) {
              const docRef = doc(db, 'users', targetOwnerUid, colName, itemToEdit.id);
              await setDoc(
                docRef,
                { ...safePayload, updatedAt: serverTimestamp() },
                { merge: true }
              );
              savedCloud = true;
              savedItemId = itemToEdit.id;
              saveLocalItem(targetOwnerUid, colName, {
                ...itemToEdit,
                ...safePayload,
                updatedAt: new Date().toISOString()
              });
            } else {
              const colRef = collection(db, 'users', targetOwnerUid, colName);
              const createdRef = await addDoc(colRef, safePayload);
              savedCloud = true;
              savedItemId = createdRef.id;
            }
          } catch (retryErr: any) {
            handleFirestoreError(
              retryErr,
              isEditing ? OperationType.UPDATE : OperationType.CREATE,
              targetPath
            );
            const localId = isEditing
              ? itemToEdit.id
              : `local_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
            savedItemId = localId;
            saveLocalItem(
              targetOwnerUid,
              colName,
              isEditing
                ? { ...itemToEdit, ...safePayload, updatedAt: new Date().toISOString() }
                : {
                    id: localId,
                    ...safePayload,
                    createdAt: { toDate: () => new Date() },
                    isLocalOnly: true
                  }
            );
          }
        } else {
          handleFirestoreError(
            cloudErr,
            isEditing ? OperationType.UPDATE : OperationType.CREATE,
            targetPath
          );
          if (isPermissionDeniedError(cloudErr)) {
            const localId = isEditing
              ? itemToEdit.id
              : `local_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
            savedItemId = localId;
            saveLocalItem(
              targetOwnerUid,
              colName,
              isEditing
                ? { ...itemToEdit, ...safePayload, updatedAt: new Date().toISOString() }
                : {
                    id: localId,
                    ...safePayload,
                    createdAt: { toDate: () => new Date() },
                    isLocalOnly: true
                  }
            );
          } else {
            throw cloudErr;
          }
        }
      }

      if (savedItemId) {
        await syncItemCollaborations({
          itemId: savedItemId,
          colName,
          subTab: activeSubTab,
          section: activeSection,
          itemTitle: title.trim(),
          coverPhoto: safePayload.coverPhoto || safePayload.photo || '',
          ownerUid: targetOwnerUid,
          ownerEmail: targetOwnerEmail,
          ownerName: targetOwnerName,
          collaborators: safePayload.collaborators,
          itemPayload: safePayload
        });
      }

      const logCategory =
        activeSubTab === 'Videos'
          ? 'Videos'
          : activeSubTab === 'Shorts'
          ? 'Shorts'
          : activeSubTab === 'Showbiz News'
          ? 'News'
          : activeSubTab === 'Photos'
          ? 'Photos'
          : activeSubTab === 'Polls'
          ? 'Polls'
          : activeSubTab === 'Products'
          ? 'Products'
          : 'Quizzes';

      logActivity({
        action: isEditing ? 'UPDATE' : 'CREATE',
        category: logCategory,
        title: `${isEditing ? 'Updated' : 'Created'} ${currentItemLabel} "${title.trim()}"`,
        details: `Section: ${activeSection} | Status: ${finalPublicationStatus} | Visibility: ${visibility}`,
        section: activeSection,
        userId: currentUser.uid,
        userEmail: currentUser.email || undefined,
        status: 'success',
        metadata: {
          subTab: activeSubTab,
          section: activeSection,
          visibility,
          publicationStatus: finalPublicationStatus,
          isEditing
        }
      }).catch(() => {});

      const statusNoun = finalPublicationStatus === 'Draft' ? 'saved as draft' : isEditing ? 'updated' : 'published';
      if (savedCloud) {
        onSuccess(`${currentItemLabel} "${title.trim()}" ${statusNoun} in Firestore successfully!`);
      } else {
        onSuccess(`${currentItemLabel} "${title.trim()}" ${statusNoun} locally.`);
      }
      onClose();
    } catch (err: any) {
      console.error('Save error:', err);
      setError(err?.message || 'Failed to save entry. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSave();
  };

  /* ---------------------------------------------------------------------- */
  /*                           Shared Field Blocks                          */
  /* ---------------------------------------------------------------------- */

  const renderVideoUrlSection = (isShort: boolean) => (
    <SectionCard
      id="section-video-url"
      icon={isShort ? <Film size={18} /> : <Video size={18} />}
      iconBgClass="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-800/60"
      title={isShort ? 'Short Video URL' : 'Video URL'}
      subtitle={
        isShort
          ? 'Paste a YouTube Shorts, TikTok, Instagram Reels, or direct MP4 URL.'
          : 'Embed or link a YouTube, Vimeo, Dailymotion, or direct video stream URL.'
      }
    >
      <div className="space-y-3">
        <div className="relative flex items-center">
          {isShort ? (
            <Film size={17} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
          ) : (
            <Video size={17} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
          )}
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => {
              setVideoUrl(e.target.value);
              if (fieldErrors.videoUrl) setFieldErrors((p) => ({ ...p, videoUrl: '' }));
            }}
            placeholder={
              isShort
                ? 'https://www.youtube.com/shorts/...'
                : 'https://www.youtube.com/watch?v=... or Vimeo / MP4 URL'
            }
            className={`w-full pl-10 pr-4 py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/70 border rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              fieldErrors.videoUrl
                ? 'border-rose-400 dark:border-rose-700'
                : 'border-zinc-300 dark:border-zinc-700'
            }`}
            required
          />
        </div>

        {fieldErrors.videoUrl && (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            <AlertCircle size={13} />
            <span>{fieldErrors.videoUrl}</span>
          </p>
        )}

        {videoUrl.trim() && (
          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-xl flex items-center gap-3.5">
            <div className="w-28 aspect-video bg-zinc-950 rounded-lg overflow-hidden shrink-0 flex items-center justify-center relative border border-zinc-200 dark:border-zinc-700">
              {getVideoThumbnail(videoUrl, coverPhoto) ? (
                <img
                  src={getVideoThumbnail(videoUrl, coverPhoto)!}
                  alt="Detected video thumbnail"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <Film size={20} className="text-zinc-500" />
              )}
              <div className="absolute inset-0 bg-black/25 flex items-center justify-center pointer-events-none">
                <div className="w-7 h-7 rounded-full bg-white/95 text-zinc-900 flex items-center justify-center shadow-xs">
                  <Play size={11} className="ml-0.5 fill-current" />
                </div>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {getVideoThumbnail(videoUrl, coverPhoto)
                  ? 'Video thumbnail detected'
                  : 'External video source linked'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                {getVideoDomain(videoUrl)}
              </p>
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );

  const renderCoverThumbnailSection = (
    label: string,
    subtitle: string,
    aspectRatio: '16:9' | '1:1' = '16:9'
  ) => (
    <SectionCard
      id="section-thumbnail"
      icon={<ImageIcon size={18} />}
      iconBgClass="bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 border-violet-200/80 dark:border-violet-800/60"
      title={label}
      subtitle={subtitle}
    >
      <ImageUploadField
        label={label}
        value={coverPhoto}
        onChange={setCoverPhoto}
        userId={currentUser.uid}
        folder={getCollectionForSubTab(activeSubTab)}
        aspectRatio={aspectRatio}
        onRequestRemove={
          coverPhoto
            ? () =>
                setConfirmState({
                  open: true,
                  title: `Remove ${label}?`,
                  description: 'Are you sure you want to remove the uploaded image? You can upload or paste another image at any time.',
                  confirmLabel: 'Remove Image',
                  onConfirm: () => {
                    setCoverPhoto('');
                    setConfirmState(null);
                  }
                })
            : undefined
        }
      />
    </SectionCard>
  );

  const renderTitleSection = (label = 'Title', placeholderText?: string) => (
    <SectionCard
      id="section-title"
      icon={<Type size={18} />}
      iconBgClass="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700"
      title={label}
      subtitle={`Enter a clear, engaging headline or name for this ${currentItemLabel.toLowerCase()}.`}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            {label} <span className="text-rose-500">*</span>
          </label>
          <span className="text-[11px] text-zinc-400 font-medium">{title.length}/160</span>
        </div>
        <input
          type="text"
          maxLength={160}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
          }}
          placeholder={placeholderText || `Enter ${currentItemLabel.toLowerCase()} title...`}
          className={`w-full px-3.5 py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/70 border rounded-xl text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
            fieldErrors.title
              ? 'border-rose-400 dark:border-rose-700'
              : 'border-zinc-300 dark:border-zinc-700'
          }`}
          required
        />
        {fieldErrors.title && (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            <AlertCircle size={13} />
            <span>{fieldErrors.title}</span>
          </p>
        )}
      </div>
    </SectionCard>
  );

  const renderDocumentSection = (subtitle: string) => (
    <SectionCard
      id="section-document"
      icon={<FileText size={18} />}
      iconBgClass="bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200/80 dark:border-blue-800/60"
      title="Document Content"
      subtitle={subtitle}
      headerRight={
        detectedDeviceType ? (
          <button
            type="button"
            onClick={handleInsertDeviceSpecsTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer transition-colors"
          >
            <Sparkles size={13} />
            <span>Insert {detectedDeviceType.toUpperCase()} Specs</span>
          </button>
        ) : undefined
      }
    >
      <DocumentEditor
        value={documentContent}
        onChange={setDocumentContent}
        placeholder={`Compose your ${currentItemLabel.toLowerCase()} content... Use headings, lists, links, or media embeds.`}
        currentOtherPhotos={otherPhotos}
        title={title}
        activeSubTab={activeSubTab}
        existingSelectedPhotos={selectedOtherPhotos}
        onUpdateSelectedPhotos={setSelectedOtherPhotos}
      />
    </SectionCard>
  );

  const renderOtherPhotoGallerySection = () => (
    <SectionCard
      id="section-other-photos"
      icon={<Images size={18} />}
      iconBgClass="bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200/80 dark:border-amber-800/60"
      title="Other Photo Field"
      subtitle="Build a multi-photo gallery with individual thumbnails, titles, descriptions, and custom ordering."
      badge={
        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-zinc-900 dark:bg-indigo-600 text-white">
          {otherPhotos.length} {otherPhotos.length === 1 ? 'Photo' : 'Photos'}
        </span>
      }
      headerRight={
        <button
          type="button"
          onClick={() =>
            setOtherPhotos((prev) => [
              ...prev,
              { id: `p-${Date.now()}-${prev.length + 1}`, photo: '', title: '', description: '' }
            ])
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white cursor-pointer transition-colors"
        >
          <Plus size={14} />
          <span>Add Photo</span>
        </button>
      }
    >
      <div className="space-y-4">
        {otherPhotos.map((item, index) => {
          const badgeText = `${index + 1} of ${otherPhotos.length}`;
          return (
            <div
              key={item.id}
              className="p-4 sm:p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/30 space-y-4"
            >
              {/* Photo Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200/80 dark:border-zinc-700/60">
                <div className="flex items-center gap-2.5">
                  <span className="px-3 py-1 rounded-lg text-xs font-extrabold bg-zinc-900 dark:bg-indigo-600 text-white tracking-wide">
                    {badgeText}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-200">
                    Gallery Photo #{index + 1}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => movePhoto(index, index - 1)}
                    className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
                    title="Move photo up"
                    aria-label={`Move photo ${badgeText} up`}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={index === otherPhotos.length - 1}
                    onClick={() => movePhoto(index, index + 1)}
                    className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
                    title="Move photo down"
                    aria-label={`Move photo ${badgeText} down`}
                  >
                    <ChevronDown size={16} />
                  </button>
                  {otherPhotos.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: `Remove Photo (${badgeText})?`,
                          description: `This will remove "${item.title.trim() || `Photo #${index + 1}`}" from your photo gallery.`,
                          confirmLabel: 'Remove Photo',
                          onConfirm: () => {
                            setOtherPhotos((prev) => prev.filter((_, i) => i !== index));
                            setConfirmState(null);
                          }
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                    >
                      <Trash2 size={14} />
                      <span>Remove Photo</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Image Thumbnail */}
              <ImageUploadField
                label={`Image Thumbnail (${badgeText})`}
                value={item.photo}
                onChange={(url) =>
                  setOtherPhotos((prev) =>
                    prev.map((p, i) => (i === index ? { ...p, photo: url } : p))
                  )
                }
                userId={currentUser.uid}
                folder="photos"
                aspectRatio="16:9"
              />

              {/* Photo Title */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Title <span className="text-zinc-400 font-normal">({badgeText})</span>
                </label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) =>
                    setOtherPhotos((prev) =>
                      prev.map((p, i) => (i === index ? { ...p, title: e.target.value } : p))
                    )
                  }
                  placeholder={`Enter title for photo ${badgeText}...`}
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Photo Description */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    Description <span className="text-zinc-400 font-normal">({badgeText})</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                    >
                      {MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleGeneratePhotoDescription(index)}
                      disabled={isGeneratingPhoto === index || !item.title.trim()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-50 cursor-pointer"
                    >
                      {isGeneratingPhoto === index ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <Sparkles size={11} />
                      )}
                      <span>Generate AI</span>
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={item.description}
                  onChange={(e) =>
                    setOtherPhotos((prev) =>
                      prev.map((p, i) => (i === index ? { ...p, description: e.target.value } : p))
                    )
                  }
                  placeholder={`Enter description for photo ${badgeText}...`}
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                />
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() =>
            setOtherPhotos((prev) => [
              ...prev,
              { id: `p-${Date.now()}-${prev.length + 1}`, photo: '', title: '', description: '' }
            ])
          }
          className="w-full py-3.5 min-h-[46px] border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 dark:hover:border-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-2xl text-xs sm:text-sm font-bold text-zinc-700 dark:text-zinc-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus size={16} />
          <span>Add Photo (becomes {otherPhotos.length + 1} of {otherPhotos.length + 1})</span>
        </button>
      </div>
    </SectionCard>
  );

  const renderAddPollSection = () => (
    <SectionCard
      id="section-add-poll"
      icon={<BarChart3 size={18} />}
      iconBgClass="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60"
      title="Add Poll"
      subtitle="Create one or more interactive poll questions with 16:9 visuals, radio options, and custom ordering."
      badge={
        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-zinc-900 dark:bg-indigo-600 text-white">
          {pollQuestions.length} {pollQuestions.length === 1 ? 'Poll' : 'Polls'}
        </span>
      }
      headerRight={
        <button
          type="button"
          onClick={() =>
            setPollQuestions((prev) => [
              ...prev,
              {
                id: `poll-q-${Date.now()}-${prev.length + 1}`,
                imageUrl: '',
                question: '',
                selectedOptionIndex: 0,
                options: [
                  { id: `opt-1-${Date.now()}`, text: 'Option 1', votes: 0 },
                  { id: `opt-2-${Date.now()}`, text: 'Option 2', votes: 0 }
                ]
              }
            ])
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white cursor-pointer transition-colors"
        >
          <Plus size={14} />
          <span>Add Question</span>
        </button>
      }
    >
      <div className="space-y-5">
        {pollQuestions.map((pq, qIndex) => {
          const badgeText = `${qIndex + 1} of ${pollQuestions.length}`;
          return (
            <div
              key={pq.id}
              className="p-4 sm:p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/30 space-y-4"
            >
              {/* Poll Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200/80 dark:border-zinc-700/60">
                <div className="flex items-center gap-2.5">
                  <span className="px-3 py-1 rounded-lg text-xs font-extrabold bg-zinc-900 dark:bg-indigo-600 text-white tracking-wide">
                    {badgeText}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-200">
                    Poll Question #{qIndex + 1}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={qIndex === 0}
                    onClick={() => movePollQuestion(qIndex, qIndex - 1)}
                    className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
                    title="Move poll question up"
                    aria-label={`Move poll ${badgeText} up`}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={qIndex === pollQuestions.length - 1}
                    onClick={() => movePollQuestion(qIndex, qIndex + 1)}
                    className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
                    title="Move poll question down"
                    aria-label={`Move poll ${badgeText} down`}
                  >
                    <ChevronDown size={16} />
                  </button>

                  {pollQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: `Remove Poll Question (${badgeText})?`,
                          description: `Are you sure you want to remove "${pq.question.trim() || `Poll #${qIndex + 1}`}" and all its options?`,
                          confirmLabel: 'Remove Question',
                          onConfirm: () => {
                            setPollQuestions((prev) => prev.filter((_, i) => i !== qIndex));
                            setConfirmState(null);
                          }
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                    >
                      <Trash2 size={14} />
                      <span>Remove Question</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Image Poll (16:9) */}
              <ImageUploadField
                label={`Image Poll (${badgeText})`}
                description="Optional 16:9 image displayed with this poll question."
                value={pq.imageUrl}
                onChange={(url) =>
                  setPollQuestions((prev) =>
                    prev.map((item, i) => (i === qIndex ? { ...item, imageUrl: url } : item))
                  )
                }
                userId={currentUser.uid}
                folder="polls"
                aspectRatio="16:9"
              />

              {/* Poll Question Text */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Poll Question <span className="text-zinc-400 font-normal">({badgeText})</span>
                </label>
                <input
                  type="text"
                  value={pq.question}
                  onChange={(e) =>
                    setPollQuestions((prev) =>
                      prev.map((item, i) =>
                        i === qIndex ? { ...item, question: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Ask your audience a question..."
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Radio Field Options */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    Radio Field Options ({pq.options.length})
                  </label>
                  {pq.options.length < 8 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPollQuestions((prev) =>
                          prev.map((item, i) =>
                            i === qIndex
                              ? {
                                  ...item,
                                  options: [
                                    ...item.options,
                                    {
                                      id: `opt-${item.options.length + 1}-${Date.now()}`,
                                      text: `Option ${item.options.length + 1}`,
                                      votes: 0
                                    }
                                  ]
                                }
                              : item
                          )
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer transition-colors"
                    >
                      <Plus size={13} />
                      <span>Add Option</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {pq.options.map((opt, optIdx) => {
                    const isSelected = pq.selectedOptionIndex === optIdx;
                    return (
                      <div
                        key={opt.id || optIdx}
                        className={`flex items-center gap-2 p-2 rounded-xl border transition-colors ${
                          isSelected
                            ? 'border-indigo-400 dark:border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/25'
                            : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`poll-radio-${pq.id}`}
                          checked={isSelected}
                          onChange={() =>
                            setPollQuestions((prev) =>
                              prev.map((item, i) =>
                                i === qIndex ? { ...item, selectedOptionIndex: optIdx } : item
                              )
                            )
                          }
                          className="w-4 h-4 ml-1 text-indigo-600 cursor-pointer shrink-0"
                          aria-label={`Select poll option ${optIdx + 1}`}
                        />
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) =>
                            setPollQuestions((prev) =>
                              prev.map((item, i) =>
                                i === qIndex
                                  ? {
                                      ...item,
                                      options: item.options.map((o, oi) =>
                                        oi === optIdx ? { ...o, text: e.target.value } : o
                                      )
                                    }
                                  : item
                              )
                            )
                          }
                          placeholder={`Option ${optIdx + 1}`}
                          className="flex-1 bg-transparent px-2 py-1.5 text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
                        />

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={optIdx === 0}
                            onClick={() => movePollOption(qIndex, optIdx, optIdx - 1)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-25 cursor-pointer"
                            title="Move option up"
                          >
                            <ChevronUp size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={optIdx === pq.options.length - 1}
                            onClick={() => movePollOption(qIndex, optIdx, optIdx + 1)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-25 cursor-pointer"
                            title="Move option down"
                          >
                            <ChevronDown size={14} />
                          </button>
                          {pq.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPollQuestions((prev) =>
                                  prev.map((item, i) => {
                                    if (i !== qIndex) return item;
                                    const filtered = item.options.filter((_, oi) => oi !== optIdx);
                                    return {
                                      ...item,
                                      options: filtered,
                                      selectedOptionIndex: Math.min(
                                        item.selectedOptionIndex,
                                        filtered.length - 1
                                      )
                                    };
                                  })
                                )
                              }
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="Remove option"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() =>
            setPollQuestions((prev) => [
              ...prev,
              {
                id: `poll-q-${Date.now()}-${prev.length + 1}`,
                imageUrl: '',
                question: '',
                selectedOptionIndex: 0,
                options: [
                  { id: `opt-1-${Date.now()}`, text: 'Option 1', votes: 0 },
                  { id: `opt-2-${Date.now()}`, text: 'Option 2', votes: 0 }
                ]
              }
            ])
          }
          className="w-full py-3.5 min-h-[46px] border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 dark:hover:border-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-2xl text-xs sm:text-sm font-bold text-zinc-700 dark:text-zinc-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus size={16} />
          <span>Add Question (becomes {pollQuestions.length + 1} of {pollQuestions.length + 1})</span>
        </button>
      </div>
    </SectionCard>
  );

  const renderAddQuizSection = () => (
    <SectionCard
      id="section-add-quiz"
      icon={<HelpCircle size={18} />}
      iconBgClass="bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border-purple-200/80 dark:border-purple-800/60"
      title="Add Quiz"
      subtitle="Add quiz questions with 16:9 visuals, 4 answer choices, and select the correct answer."
      badge={
        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-zinc-900 dark:bg-indigo-600 text-white">
          {quizQuestions.length} {quizQuestions.length === 1 ? 'Question' : 'Questions'}
        </span>
      }
      headerRight={
        <button
          type="button"
          onClick={() =>
            setQuizQuestions((prev) => [
              ...prev,
              {
                id: `quiz-q-${Date.now()}-${prev.length + 1}`,
                imageUrl: '',
                question: '',
                options: ['', '', '', ''],
                correctIndex: 0
              }
            ])
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white cursor-pointer transition-colors"
        >
          <Plus size={14} />
          <span>Add Question</span>
        </button>
      }
    >
      <div className="space-y-5">
        {quizQuestions.map((q, qIdx) => {
          const badgeText = `${qIdx + 1} of ${quizQuestions.length}`;
          return (
            <div
              key={q.id}
              className="p-4 sm:p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/30 space-y-4"
            >
              {/* Quiz Question Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200/80 dark:border-zinc-700/60">
                <div className="flex items-center gap-2.5">
                  <span className="px-3 py-1 rounded-lg text-xs font-extrabold bg-zinc-900 dark:bg-indigo-600 text-white tracking-wide">
                    {badgeText}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-200">
                    Question #{qIdx + 1}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={qIdx === 0}
                    onClick={() => moveQuizQuestion(qIdx, qIdx - 1)}
                    className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
                    title="Move question up"
                    aria-label={`Move question ${badgeText} up`}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={qIdx === quizQuestions.length - 1}
                    onClick={() => moveQuizQuestion(qIdx, qIdx + 1)}
                    className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
                    title="Move question down"
                    aria-label={`Move question ${badgeText} down`}
                  >
                    <ChevronDown size={16} />
                  </button>

                  {quizQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: `Remove Question (${badgeText})?`,
                          description: `Are you sure you want to remove "${q.question.trim() || `Question #${qIdx + 1}`}" from this quiz?`,
                          confirmLabel: 'Remove Question',
                          onConfirm: () => {
                            setQuizQuestions((prev) => prev.filter((_, i) => i !== qIdx));
                            setConfirmState(null);
                          }
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                    >
                      <Trash2 size={14} />
                      <span>Remove Question</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Image Quiz (16:9) */}
              <ImageUploadField
                label={`Image Quiz (${badgeText})`}
                description="Optional 16:9 visual clue or photo for this quiz question."
                value={q.imageUrl}
                onChange={(url) =>
                  setQuizQuestions((prev) =>
                    prev.map((item, i) => (i === qIdx ? { ...item, imageUrl: url } : item))
                  )
                }
                userId={currentUser.uid}
                folder="quiz"
                aspectRatio="16:9"
              />

              {/* Title Question */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Title Question <span className="text-zinc-400 font-normal">({badgeText})</span>
                </label>
                <input
                  type="text"
                  value={q.question}
                  onChange={(e) =>
                    setQuizQuestions((prev) =>
                      prev.map((item, i) =>
                        i === qIdx ? { ...item, question: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Enter your quiz question..."
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* 4 Radio Answer Options */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    Radio Options (Select Correct Answer)
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    Correct: Answer {q.correctIndex + 1}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[0, 1, 2, 3].map((optIdx) => {
                    const isCorrect = q.correctIndex === optIdx;
                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors ${
                          isCorrect
                            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                            : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`quiz-correct-${q.id}`}
                          checked={isCorrect}
                          onChange={() =>
                            setQuizQuestions((prev) =>
                              prev.map((item, i) =>
                                i === qIdx ? { ...item, correctIndex: optIdx } : item
                              )
                            )
                          }
                          className="w-4 h-4 text-emerald-600 cursor-pointer shrink-0"
                          title={`Mark Answer ${optIdx + 1} as correct`}
                          aria-label={`Mark Answer ${optIdx + 1} as correct answer`}
                        />
                        <div className="flex-1 min-w-0">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-0.5">
                            Answer {optIdx + 1}
                            {isCorrect && (
                              <span className="ml-1.5 text-emerald-700 dark:text-emerald-400">
                                · Correct
                              </span>
                            )}
                          </label>
                          <input
                            type="text"
                            value={q.options[optIdx] || ''}
                            onChange={(e) =>
                              setQuizQuestions((prev) =>
                                prev.map((item, i) => {
                                  if (i !== qIdx) return item;
                                  const nextOpts: [string, string, string, string] = [
                                    item.options[0],
                                    item.options[1],
                                    item.options[2],
                                    item.options[3]
                                  ];
                                  nextOpts[optIdx] = e.target.value;
                                  return { ...item, options: nextOpts };
                                })
                              )
                            }
                            placeholder={`Enter Answer ${optIdx + 1}...`}
                            className="w-full bg-transparent text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() =>
            setQuizQuestions((prev) => [
              ...prev,
              {
                id: `quiz-q-${Date.now()}-${prev.length + 1}`,
                imageUrl: '',
                question: '',
                options: ['', '', '', ''],
                correctIndex: 0
              }
            ])
          }
          className="w-full py-3.5 min-h-[46px] border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 dark:hover:border-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-2xl text-xs sm:text-sm font-bold text-zinc-700 dark:text-zinc-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus size={16} />
          <span>Add Question (becomes {quizQuestions.length + 1} of {quizQuestions.length + 1})</span>
        </button>
      </div>
    </SectionCard>
  );

  const renderProductPricingSection = () => (
    <SectionCard
      id="section-pricing"
      icon={<DollarSign size={18} />}
      iconBgClass="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60"
      title="Pricing"
      subtitle="Set the product selling price, optional original price & discount, currency, and stock availability."
      badge={
        computedSavingsBadge ? (
          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            {computedSavingsBadge}
          </span>
        ) : undefined
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Product Price */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
            Product Price <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={productPrice}
            onChange={(e) => {
              setProductPrice(e.target.value);
              if (fieldErrors.productPrice) setFieldErrors((p) => ({ ...p, productPrice: '' }));
            }}
            placeholder="0.00"
            className={`w-full px-3.5 py-2.5 min-h-[42px] bg-zinc-50 dark:bg-zinc-800/70 border rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              fieldErrors.productPrice
                ? 'border-rose-400 dark:border-rose-700'
                : 'border-zinc-300 dark:border-zinc-700'
            }`}
            required
          />
          {fieldErrors.productPrice && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1">
              {fieldErrors.productPrice}
            </p>
          )}
        </div>

        {/* Original Price (optional) */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
            Original Price <span className="text-zinc-400 font-normal">(Optional)</span>
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={productOriginalPrice}
            onChange={(e) => setProductOriginalPrice(e.target.value)}
            placeholder="0.00"
            className="w-full px-3.5 py-2.5 min-h-[42px] bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Discount (optional) */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
            Discount <span className="text-zinc-400 font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            value={productDiscount}
            onChange={(e) => setProductDiscount(e.target.value)}
            placeholder={computedSavingsBadge || 'e.g. 20% OFF or ₱500 OFF'}
            className="w-full px-3.5 py-2.5 min-h-[42px] bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Currency Selection */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
            Currency
          </label>
          <select
            value={productCurrency}
            onChange={(e) => setProductCurrency(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[42px] bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="PHP">PHP (₱) — Philippine Peso</option>
            <option value="USD">USD ($) — US Dollar</option>
            <option value="EUR">EUR (€) — Euro</option>
            <option value="GBP">GBP (£) — British Pound</option>
            <option value="JPY">JPY (¥) — Japanese Yen</option>
            <option value="SGD">SGD (S$) — Singapore Dollar</option>
          </select>
        </div>

        {/* Availability / Stock Status */}
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
            Availability / Stock Status
          </label>
          <select
            value={productStockStatus}
            onChange={(e) =>
              setProductStockStatus(
                e.target.value as 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Pre-Order'
              )
            }
            className="w-full px-3.5 py-2.5 min-h-[42px] bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Pre-Order">Pre-Order</option>
          </select>
        </div>
      </div>
    </SectionCard>
  );

  const renderSharedBottomSections = () => (
    <>
      <CollaborationsSection
        collaborators={collaborators}
        currentUserEmail={currentUser.email}
        isOwnerUser={isOwnerUser}
        editingRole={editingRole}
        targetOwnerName={targetOwnerName}
        targetOwnerEmail={targetOwnerEmail}
        collabEmailInput={collabEmailInput}
        setCollabEmailInput={setCollabEmailInput}
        collabRoleInput={collabRoleInput}
        setCollabRoleInput={setCollabRoleInput}
        collabError={collabError}
        setCollabError={setCollabError}
        collabStatusFilter={collabStatusFilter}
        setCollabStatusFilter={setCollabStatusFilter}
        totalPendingEmailInvitesCount={totalPendingEmailInvitesCount}
        isEmailInvitesLimitReached={isEmailInvitesLimitReached}
        copiedInviteId={copiedInviteId}
        onAddCollaborator={handleAddCollaborator}
        onChangeRole={handleChangeCollaboratorRole}
        onRevoke={handleRevokeCollaborator}
        onReinvite={handleResetCollaboratorPending}
        onRemoveRequest={(collab) =>
          setConfirmState({
            open: true,
            title: 'Remove Collaborator?',
            description: `Remove ${collab.email} (${collab.role}) from this content? They will no longer have shared access.`,
            confirmLabel: 'Remove Collaborator',
            onConfirm: () => {
              setCollabError('');
              setCollaborators((prev) => prev.filter((c) => c.id !== collab.id));
              setConfirmState(null);
            }
          })
        }
        onCopyInvite={handleCopyInviteSummary}
      />

      <PublishingLocationsSection
        publishDate={publishDate}
        setPublishDate={setPublishDate}
        publishTime={publishTime}
        setPublishTime={setPublishTime}
        visibility={visibility}
        setVisibility={setVisibility}
        publicationStatus={publicationStatus}
        setPublicationStatus={setPublicationStatus}
        pageLocation={pageLocation}
        setPageLocation={setPageLocation}
        eventLocation={eventLocation}
        setEventLocation={setEventLocation}
        userPagesList={userPagesList}
        userEventsList={userEventsList}
      />

      <TagsCustomLabelsSection
        tags={tags}
        setTags={setTags}
        customLabels={customLabels}
        setCustomLabels={setCustomLabels}
        availableSuggestions={existingUserTags}
        maxTags={currentConfig.limits.tags ?? 20}
      />
    </>
  );

  return (
    <div className="fixed inset-0 z-50 bg-zinc-50 dark:bg-zinc-950 flex flex-col w-full h-full min-h-0 overflow-hidden">
      {/* Sticky Top Header Bar */}
      <header className="w-full bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3 shrink-0 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-2.5 min-h-[40px] min-w-[40px] rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title={`Back to ${currentItemLabel}`}
            aria-label={`Back to ${currentItemLabel}`}
          >
            <ArrowLeft size={16} />
          </button>

          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/80 dark:border-indigo-800/60 hidden sm:flex items-center justify-center shrink-0">
            {getHeaderIcon()}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                {activeSection}
              </span>
              <h1 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                {getModalTitle()}
              </h1>
              {hydratingEdit && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  <Loader2 size={12} className="animate-spin" />
                  <span>Syncing...</span>
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {isEditing
                ? `Editing saved ${currentItemLabel.toLowerCase()} details and publishing settings.`
                : `Compose and configure your new ${currentItemLabel.toLowerCase()} entry.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            disabled={saving}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer transition-colors"
          >
            <Eye size={14} />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => executeSave(publicationStatus === 'Draft' ? 'Draft' : 'Published')}
            disabled={saving}
            className={`px-4 py-2 min-h-[40px] text-xs font-bold text-white disabled:opacity-60 rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 shadow-xs ${
              publicationStatus === 'Draft'
                ? 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500'
                : 'bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500'
            }`}
          >
            {saving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>
                  {publicationStatus === 'Draft'
                    ? 'Saving Draft...'
                    : isEditing
                    ? 'Updating...'
                    : 'Publishing...'}
                </span>
              </>
            ) : publicationStatus === 'Draft' ? (
              <>
                <Save size={14} />
                <span>Save Draft</span>
              </>
            ) : (
              <>
                <Rocket size={14} />
                <span>{isEditing ? 'Update' : 'Publish'}</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Scrollable Main Content Column */}
      <form
        onSubmit={handleSubmit}
        className="flex-1 w-full overflow-y-auto min-h-0 bg-zinc-50/70 dark:bg-zinc-950"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {/* Global Error / Quota Banner */}
          {error && (
            <div
              role="alert"
              className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 rounded-2xl text-xs sm:text-sm font-semibold flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 shadow-2xs"
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                <AlertCircle size={17} className="shrink-0 text-rose-600 dark:text-rose-400" />
                <span className="leading-snug">{error}</span>
              </div>
              {(error.toLowerCase().includes('quota') || error.toLowerCase().includes('exceeded')) &&
                onSelectTier && (
                  <UpgradePlanButton
                    id="btn-create-modal-quota-upgrade"
                    onClick={() => {
                      onClose();
                      onSelectTier();
                    }}
                    size="sm"
                  />
                )}
            </div>
          )}

          {/* 1. VIDEOS CONTENT */}
          {activeSubTab === 'Videos' && (
            <>
              {renderVideoUrlSection(false)}
              {renderTitleSection('Title', 'Enter video title...')}
              {renderDocumentSection('Write your video description, show notes, links, and formatted text.')}
              {renderSharedBottomSections()}
            </>
          )}

          {/* 2. SHORTS CONTENT */}
          {activeSubTab === 'Shorts' && (
            <>
              {renderVideoUrlSection(true)}
              {renderTitleSection('Title', 'Enter Shorts title...')}
              {renderDocumentSection('Add captions, context, links, or notes for this Short.')}
              {renderSharedBottomSections()}
            </>
          )}

          {/* 3. SHOWBIZ NEWS CONTENT */}
          {activeSubTab === 'Showbiz News' && (
            <>
              {renderCoverThumbnailSection(
                'Image Thumbnail',
                'Upload the featured news thumbnail with preview, replace, and remove options.',
                '16:9'
              )}
              {renderTitleSection('Title', 'Enter news headline...')}
              {renderDocumentSection('Compose the full Showbiz News article using headings, quotes, links, and media.')}
              {renderSharedBottomSections()}
            </>
          )}

          {/* 4. PHOTOS CONTENT */}
          {activeSubTab === 'Photos' && (
            <>
              {renderCoverThumbnailSection(
                'Image Thumbnail',
                'Upload the main cover image for your photo collection.',
                '16:9'
              )}
              {renderTitleSection('Title', 'Enter photo post title...')}
              {renderDocumentSection('Write the story or description for this photo collection.')}
              {renderOtherPhotoGallerySection()}
              {renderSharedBottomSections()}
            </>
          )}

          {/* 5. POLLS CONTENT */}
          {activeSubTab === 'Polls' && (
            <>
              {renderCoverThumbnailSection(
                'Image Thumbnail',
                'Upload the main cover image displayed at the top of your poll.',
                '16:9'
              )}
              {renderTitleSection('Title', 'Enter poll title...')}
              {renderDocumentSection('Add background context or instructions for voters.')}
              {renderAddPollSection()}
              {renderSharedBottomSections()}
            </>
          )}

          {/* 6. QUIZ CONTENT */}
          {(activeSubTab === 'Quizzes' || activeSubTab === 'Quiz') && (
            <>
              {renderCoverThumbnailSection(
                'Image Thumbnail',
                'Upload the main cover image for this quiz.',
                '16:9'
              )}
              {renderTitleSection('Title', 'Enter quiz title...')}
              {renderDocumentSection('Introduce the quiz rules, theme, or background details.')}
              {renderAddQuizSection()}
              {renderSharedBottomSections()}
            </>
          )}

          {/* 7. PRODUCTS CONTENT */}
          {activeSubTab === 'Products' && (
            <>
              {renderCoverThumbnailSection(
                'Product Photo',
                'Upload a square 1:1 product photo with preview, replace, and remove controls.',
                '1:1'
              )}
              {renderTitleSection('Title', 'Enter product name...')}
              {renderDocumentSection('Write a detailed product description, specifications, and highlights.')}
              {renderProductPricingSection()}
              {renderSharedBottomSections()}
            </>
          )}
        </div>
      </form>

      {/* Confirmation Dialog for Destructive Actions */}
      <ConfirmActionDialog
        open={Boolean(confirmState?.open)}
        title={confirmState?.title || 'Confirm Action'}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      {/* Full Live Preview Modal */}
      <ContentPreviewModal
        open={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        activeSection={activeSection}
        activeSubTab={activeSubTab}
        title={title}
        videoUrl={videoUrl}
        coverPhoto={coverPhoto}
        documentContent={documentContent}
        otherPhotos={otherPhotos}
        selectedOtherPhotos={selectedOtherPhotos}
        pollQuestions={pollQuestions}
        quizQuestions={quizQuestions}
        productPrice={productPrice}
        productOriginalPrice={productOriginalPrice}
        productDiscount={productDiscount || computedSavingsBadge}
        productCurrency={productCurrency}
        productStockStatus={productStockStatus}
        visibility={visibility}
        publicationStatus={publicationStatus}
        publishDate={publishDate}
        publishTime={publishTime}
        pageLocation={pageLocation}
        eventLocation={eventLocation}
        tags={tags}
        customLabels={customLabels}
        collaboratorsCount={collaborators.length}
      />
    </div>
  );
}
