import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MoreVertical,
  Pencil,
  Copy,
  Check,
  Flag,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Share2,
  Award,
  RotateCcw,
  HelpCircle,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { SubTab, UserProfile } from '../types';
import { parseDate, getRelativeTime, getPublishedAndEditedDateTime } from '../utils/dateHelper';
import { getLocalItems, saveLocalItem } from '../utils/firestoreHelper';
import { getUserCollaborationRole } from '../utils/collaborationHelper';
import { logActivity } from '../utils/activityLogger';
import { getCategoryThumbnailSvg } from './TopContentBreakdownWidget';
import LikeReactShareBar from './LikeReactShareBar';
import CommentsSection, { getCollectionNameFromTab } from './CommentsSection';
import ContentTagsSection from './ContentTagsSection';

interface QuizViewerProps {
  item: any;
  subTab: SubTab;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  relatedFallbackItems?: any[];
  onSelectQuiz: (quizItem: any) => void;
  onEdit?: (quizItem: any) => void;
  onDelete?: (quizItem: any) => void;
  onSelectTag?: (tag: string) => void;
  onNavigateToTagsPage?: (tag?: string) => void;
}

interface NormalizedQuizQuestion {
  id: string;
  imageUrl: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const REPORT_REASONS = [
  'Incorrect answer key or misleading question',
  'Copyright or attribution concern',
  'Inappropriate or policy-violating content',
  'Spam or duplicate quiz',
  'Other issue'
];

const formatCompactDate = (rawDate: any): string => {
  const parsed = parseDate(rawDate);
  if (!parsed) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(parsed);
  } catch {
    return getRelativeTime(parsed);
  }
};

const isSafeMediaUrl = (url: string): boolean => {
  const trimmed = url.trim();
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

const isSafeExternalLink = (url: string): boolean => {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const resolveQuizCover = (record: any): string => {
  if (!record) return '';
  const candidates = [
    record.coverPhoto,
    record.photo,
    record.photoUrl,
    record.thumbnail,
    record.thumbnailUrl,
    record.imageUrl,
    record.image,
    record.quiz?.coverPhoto
  ];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim()) {
      return cand.trim();
    }
  }
  return '';
};

const stripMarkupForPlainText = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .trim();
};

const normalizeQuizQuestions = (record: any): NormalizedQuizQuestion[] => {
  const rawList = Array.isArray(record?.quiz?.questions)
    ? record.quiz.questions
    : Array.isArray(record?.questions)
    ? record.questions
    : [];

  return rawList.map((q: any, idx: number) => {
    const rawOptions = Array.isArray(q?.options)
      ? q.options
      : Array.isArray(q?.answers)
      ? q.answers
      : [];
    const options = rawOptions
      .map((opt: any, oIdx: number) => {
        const text =
          typeof opt === 'string'
            ? opt.trim()
            : String(opt?.text || opt?.label || '').trim();
        return text || `Answer ${oIdx + 1}`;
      })
      .slice(0, 4);

    const parsedCorrect =
      typeof q?.correctIndex === 'number'
        ? q.correctIndex
        : parseInt(String(q?.correctIndex ?? q?.correctAnswerIndex ?? 0), 10);

    const safeCorrectIndex =
      Number.isFinite(parsedCorrect) && parsedCorrect >= 0 && parsedCorrect < Math.max(options.length, 1)
        ? parsedCorrect
        : 0;

    return {
      id: q?.id || `quiz-q-${idx + 1}`,
      imageUrl: typeof q?.imageUrl === 'string' ? q.imageUrl.trim() : typeof q?.image === 'string' ? q.image.trim() : '',
      question: String(q?.question || q?.title || `Question ${idx + 1}`),
      options,
      correctIndex: safeCorrectIndex,
      explanation: String(q?.explanation || q?.feedback || q?.rationale || '').trim()
    };
  });
};

export default function QuizViewer({
  item,
  subTab,
  currentUser,
  currentUserProfile,
  relatedFallbackItems = [],
  onSelectQuiz,
  onEdit,
  onDelete,
  onSelectTag,
  onNavigateToTagsPage
}: QuizViewerProps) {
  const containerTopRef = useRef<HTMLDivElement | null>(null);
  const quizSectionRef = useRef<HTMLElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const [liveItem, setLiveItem] = useState<any>(item);
  const coverUrl = useMemo(() => resolveQuizCover(liveItem), [liveItem]);
  const [coverStatus, setCoverStatus] = useState<'loading' | 'loaded' | 'error'>(
    coverUrl ? 'loading' : 'error'
  );
  const handleCoverImgRef = (node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setCoverStatus('loaded');
    }
  };
  const [questionImgErrors, setQuestionImgErrors] = useState<Record<string, boolean>>({});

  // Related state
  const [showAllRelated, setShowAllRelated] = useState(false);

  // Interactive Quiz state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizValidationError, setQuizValidationError] = useState<string | null>(null);
  const [quizSubmitError, setQuizSubmitError] = useState<string | null>(null);

  // Action menus & dialogs
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copiedLinkToast, setCopiedLinkToast] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [showAuthorProfileModal, setShowAuthorProfileModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);

  // Report state
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNotes, setReportNotes] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Author & Related Quizzes
  const [authorName, setAuthorName] = useState<string>(
    item?._ownerName || item?.ownerName || 'Quiz Creator'
  );
  const [authorProfile, setAuthorProfile] = useState<Partial<UserProfile> | null>(null);
  const [relatedQuizzes, setRelatedQuizzes] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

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

  const questions = useMemo(() => normalizeQuizQuestions(liveItem), [liveItem]);

  const allowRetake = useMemo(() => {
    const qCfg = liveItem?.quiz || {};
    if (qCfg.allowRetake === false || liveItem?.allowRetake === false) return false;
    if (qCfg.preventRetake === true || liveItem?.preventRetake === true) return false;
    if (qCfg.singleAttempt === true || liveItem?.singleAttempt === true) return false;
    return true;
  }, [liveItem]);

  const showCorrectBeforeSubmit = Boolean(
    liveItem?.quiz?.showCorrectAnswersBeforeSubmit ||
      liveItem?.showCorrectAnswersBeforeSubmit
  );

  // Hydrate saved single-attempt submission if retakes are disabled
  const hydrateLockedSubmissionIfNeeded = (record: any, retakeAllowed: boolean) => {
    if (retakeAllowed || !record?.id) {
      setQuizAnswers({});
      setQuizSubmitted(false);
      return;
    }

    const uidKey = activeUid || 'guest';
    let savedAnswers: Record<number, number> | null = null;

    if (record?.submittedUsers && record.submittedUsers[uidKey]?.answers) {
      savedAnswers = record.submittedUsers[uidKey].answers;
    } else if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(`dmm_quiz_submission_${record.id}_${uidKey}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.answers === 'object') {
            savedAnswers = parsed.answers;
          }
        }
      } catch {
        // Ignore storage read errors
      }
    }

    if (savedAnswers) {
      setQuizAnswers(savedAnswers);
      setQuizSubmitted(true);
    } else {
      setQuizAnswers({});
      setQuizSubmitted(false);
    }
  };

  // Reset view when switching quizzes
  useEffect(() => {
    setLiveItem(item);
    const nextCover = resolveQuizCover(item);
    setCoverStatus(nextCover ? 'loading' : 'error');
    setQuestionImgErrors({});
    setCurrentQuestionIndex(0);
    setShowAllRelated(false);
    setShowMoreMenu(false);
    setShowAuthorProfileModal(false);
    setShowReportModal(false);
    setShowDeleteConfirmModal(false);
    setQuizValidationError(null);
    setQuizSubmitError(null);
    setActionFeedback(null);

    const nextAllowRetake =
      item?.quiz?.allowRetake !== false &&
      item?.allowRetake !== false &&
      item?.quiz?.preventRetake !== true &&
      item?.preventRetake !== true &&
      item?.quiz?.singleAttempt !== true &&
      item?.singleAttempt !== true;
    hydrateLockedSubmissionIfNeeded(item, nextAllowRetake);
  }, [item?.id]);

  // Real-time Firestore listener so updates & question edits reflect immediately
  useEffect(() => {
    if (!item?.id || !ownerUid || item?.isLocalOnly) return;

    const quizDocRef = doc(db, 'users', ownerUid, 'quiz', item.id);
    const unsubscribe = onSnapshot(
      quizDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = { id: snap.id, ...snap.data() } as any;
          setLiveItem(data);
          const retakeAllowed =
            data?.quiz?.allowRetake !== false &&
            data?.allowRetake !== false &&
            data?.quiz?.preventRetake !== true &&
            data?.preventRetake !== true &&
            data?.quiz?.singleAttempt !== true &&
            data?.singleAttempt !== true;
          const uidKey = activeUid || 'guest';
          const savedFromSnap = data?.submittedUsers?.[uidKey]?.answers;
          if (!retakeAllowed && savedFromSnap && typeof savedFromSnap === 'object') {
            setQuizAnswers(savedFromSnap);
            setQuizSubmitted(true);
          }
        }
      },
      () => {
        // Keep current item state silently on transient/offline error
      }
    );

    return () => unsubscribe();
  }, [item?.id, ownerUid, item?.isLocalOnly]);

  // Clamp question index if questions length changes
  useEffect(() => {
    if (questions.length > 0 && currentQuestionIndex >= questions.length) {
      setCurrentQuestionIndex(questions.length - 1);
    }
  }, [questions.length, currentQuestionIndex]);

  // Close More Options dropdown on outside click / Escape
  useEffect(() => {
    if (!showMoreMenu) return;
    const onDown = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMoreMenu(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showMoreMenu]);

  // Close dialogs on Escape
  useEffect(() => {
    if (!showAuthorProfileModal && !showReportModal && !showDeleteConfirmModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !reportSubmitting) {
        setShowAuthorProfileModal(false);
        setShowReportModal(false);
        setShowDeleteConfirmModal(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showAuthorProfileModal, showReportModal, showDeleteConfirmModal, reportSubmitting]);

  // Resolve Author Profile
  useEffect(() => {
    let mounted = true;
    const fallbackName =
      item?._ownerName ||
      item?.ownerName ||
      (ownerUid === activeUid
        ? currentUserProfile?.fullName ||
          currentUser?.displayName ||
          currentUser?.email?.split('@')[0]
        : '') ||
      'Quiz Creator';

    setAuthorName(fallbackName);
    if (ownerUid === activeUid && currentUserProfile) {
      setAuthorProfile(currentUserProfile);
    } else {
      setAuthorProfile({ fullName: fallbackName });
    }

    if (!ownerUid) return;

    const loadAuthor = async () => {
      try {
        const snap = await getDoc(doc(db, 'users', ownerUid));
        if (snap.exists() && mounted) {
          const data = snap.data() as Partial<UserProfile>;
          setAuthorProfile(data);
          if (data.fullName) {
            setAuthorName(data.fullName);
          }
        }
      } catch {
        // Keep fallback name
      }
    };

    loadAuthor();
    return () => {
      mounted = false;
    };
  }, [item, ownerUid, activeUid, currentUser, currentUserProfile]);

  // Fetch Related Quizzes dynamically
  useEffect(() => {
    let mounted = true;
    const loadRelated = async () => {
      setLoadingRelated(true);
      const colName = getCollectionNameFromTab(subTab || 'Quizzes');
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
        setRelatedQuizzes(list);
        setLoadingRelated(false);
      }
    };

    loadRelated();
    return () => {
      mounted = false;
    };
  }, [item?.id, ownerUid, subTab, relatedFallbackItems]);

  // Published & Edited dates
  const { publishedText, editedText } = useMemo(
    () => getPublishedAndEditedDateTime(liveItem),
    [liveItem]
  );

  // Description processing
  const rawDescription = useMemo(() => {
    return stripMarkupForPlainText(liveItem?.document || liveItem?.description || '');
  }, [liveItem?.document, liveItem?.description]);

  const renderDescriptionTokens = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n');
    const tokenRegex =
      /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+|#[a-zA-Z0-9_]+)/g;

    return lines.map((line, lineIdx) => {
      if (!line.trim()) {
        return <div key={`br-${lineIdx}`} className="h-2.5" />;
      }

      const parts = line.split(tokenRegex);
      return (
        <p key={`ln-${lineIdx}`} className="leading-relaxed">
          {parts.map((part, pIdx) => {
            if (!part) return null;
            const key = `p-${lineIdx}-${pIdx}`;

            if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
              return (
                <strong key={key} className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {part.slice(2, -2)}
                </strong>
              );
            }

            if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
              return (
                <em key={key} className="italic">
                  {part.slice(1, -1)}
                </em>
              );
            }

            const mdLink = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
            if (mdLink) {
              const label = mdLink[1];
              const href = mdLink[2].trim();
              if (isSafeExternalLink(href)) {
                return (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] dark:text-[#60A5FA] hover:underline font-medium"
                  >
                    {label}
                  </a>
                );
              }
              return <React.Fragment key={key}>{label}</React.Fragment>;
            }

            if (/^https?:\/\//i.test(part) && isSafeExternalLink(part)) {
              return (
                <a
                  key={key}
                  href={part}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2563EB] dark:text-[#60A5FA] hover:underline break-all font-medium"
                >
                  {part}
                </a>
              );
            }

            if (/^#[a-zA-Z0-9_]+$/.test(part)) {
              const cleanTag = part.slice(1);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectTag?.(cleanTag)}
                  className="text-[#2563EB] dark:text-[#60A5FA] hover:underline font-medium cursor-pointer"
                >
                  {part}
                </button>
              );
            }

            return <React.Fragment key={key}>{part}</React.Fragment>;
          })}
        </p>
      );
    });
  };

  // Quiz validation & score calculations
  const unansweredIndices = useMemo(() => {
    const missing: number[] = [];
    questions.forEach((q, idx) => {
      const val = quizAnswers[idx];
      if (typeof val !== 'number' || val < 0 || val >= q.options.length) {
        missing.push(idx);
      }
    });
    return missing;
  }, [questions, quizAnswers]);

  const answeredCount = questions.length - unansweredIndices.length;
  const allQuestionsAnswered = questions.length > 0 && unansweredIndices.length === 0;

  const scoreSummary = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    questions.forEach((q, idx) => {
      const selected = quizAnswers[idx];
      if (selected === q.correctIndex) {
        correct += 1;
      } else {
        incorrect += 1;
      }
    });
    const total = questions.length;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correct, incorrect, total, percentage };
  }, [questions, quizAnswers]);

  const handleSelectAnswer = (qIdx: number, optIdx: number) => {
    if (quizSubmitted || submittingQuiz) return;
    setQuizValidationError(null);
    setQuizSubmitError(null);
    setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quizSubmitted || submittingQuiz || questions.length === 0) return;

    if (!allQuestionsAnswered) {
      const firstMissing = unansweredIndices[0];
      setQuizValidationError(
        `Please select an answer for all questions before submitting (${unansweredIndices.length} remaining).`
      );
      if (typeof firstMissing === 'number') {
        setCurrentQuestionIndex(firstMissing);
      }
      return;
    }

    setSubmittingQuiz(true);
    setQuizValidationError(null);
    setQuizSubmitError(null);

    try {
      const uidKey = activeUid || 'guest';
      const submissionRecord = {
        answers: quizAnswers,
        score: scoreSummary.correct,
        correctCount: scoreSummary.correct,
        incorrectCount: scoreSummary.incorrect,
        totalQuestions: scoreSummary.total,
        percentage: scoreSummary.percentage,
        submittedAt: new Date().toISOString()
      };

      const nextAnswersCount =
        typeof liveItem?.answersCount === 'number' ? liveItem.answersCount + 1 : 1;
      const updatedSubmittedUsers = {
        ...(liveItem?.submittedUsers || {}),
        [uidKey]: submissionRecord
      };

      if (typeof window !== 'undefined' && liveItem?.id) {
        try {
          window.localStorage.setItem(
            `dmm_quiz_submission_${liveItem.id}_${uidKey}`,
            JSON.stringify(submissionRecord)
          );
        } catch {
          // Ignore storage quota
        }
      }

      if (liveItem?.isLocalOnly && ownerUid && liveItem?.id) {
        saveLocalItem(ownerUid, 'quiz', {
          ...liveItem,
          answersCount: nextAnswersCount,
          submittedUsers: updatedSubmittedUsers
        });
      } else if (ownerUid && liveItem?.id && activeUid) {
        await setDoc(
          doc(db, 'users', ownerUid, 'quiz', liveItem.id),
          {
            answersCount: nextAnswersCount,
            submittedUsers: updatedSubmittedUsers
          },
          { merge: true }
        );
      }

      setLiveItem((prev: any) => ({
        ...prev,
        answersCount: nextAnswersCount,
        submittedUsers: updatedSubmittedUsers
      }));
      setQuizSubmitted(true);
      quizSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      await logActivity({
        userId: activeUid || 'anonymous',
        action: 'UPDATE',
        category: 'Quizzes',
        title: `Completed Quiz "${liveItem?.title || 'Quiz'}"`,
        details: `Score: ${scoreSummary.correct}/${scoreSummary.total} (${scoreSummary.percentage}%)`,
        section: liveItem?.section,
        status: 'success'
      }).catch(() => {});
    } catch (err: any) {
      setQuizSubmitError(err?.message || 'Unable to submit quiz right now. Please try again.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleRetakeQuiz = () => {
    if (!allowRetake || submittingQuiz) return;
    setQuizSubmitted(false);
    setQuizAnswers({});
    setCurrentQuestionIndex(0);
    setQuizValidationError(null);
    setQuizSubmitError(null);
    quizSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const getQuizShareUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    return liveItem?.id
      ? `${origin}${pathname}?tab=${encodeURIComponent(subTab || 'Quizzes')}&item=${encodeURIComponent(liveItem.id)}`
      : typeof window !== 'undefined'
      ? window.location.href
      : '';
  };

  const handleShareResults = async () => {
    const url = getQuizShareUrl();
    const quizTitle = liveItem?.title || 'Quiz';
    const text = `I scored ${scoreSummary.correct}/${scoreSummary.total} (${scoreSummary.percentage}%) on "${quizTitle}"!`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: quizTitle, text, url });
        setActionFeedback('Quiz results shared!');
        setTimeout(() => setActionFeedback(null), 3000);
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }

    try {
      const payload = `${text} ${url}`.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload);
      } else {
        const ta = document.createElement('textarea');
        ta.value = payload;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setActionFeedback('Results copied to clipboard!');
      setTimeout(() => setActionFeedback(null), 3000);
    } catch {
      setActionFeedback('Unable to copy results right now.');
      setTimeout(() => setActionFeedback(null), 3000);
    }
  };

  const handleCopyQuizLink = async () => {
    const targetUrl = getQuizShareUrl();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(targetUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = targetUrl;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedLinkToast(true);
      setActionFeedback('Quiz link copied to clipboard.');
      setTimeout(() => {
        setCopiedLinkToast(false);
        setShowMoreMenu(false);
      }, 900);
      setTimeout(() => setActionFeedback(null), 2800);
    } catch {
      setShowMoreMenu(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportSubmitting) return;
    setReportSubmitting(true);
    try {
      await logActivity({
        userId: activeUid || 'anonymous',
        action: 'UPDATE',
        category: 'Quizzes',
        title: `Reported Quiz "${liveItem?.title || 'Quiz'}"`,
        details: `${reportReason}${reportNotes.trim() ? ` — ${reportNotes.trim()}` : ''}`,
        section: liveItem?.section,
        status: 'info'
      }).catch(() => {});

      setShowReportModal(false);
      setReportNotes('');
      setActionFeedback('Quiz report submitted. Thank you for helping keep content accurate.');
      setTimeout(() => setActionFeedback(null), 4000);
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleSelectRelated = (relItem: any) => {
    onSelectQuiz(relItem);
    if (containerTopRef.current) {
      containerTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // More Options Dropdown (4th icon-only action in horizontal Action Bar)
  const moreOptionsAction = (
    <div ref={moreMenuRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setShowMoreMenu((prev) => !prev);
        }}
        title="More Options"
        aria-label="More Options"
        aria-haspopup="menu"
        aria-expanded={showMoreMenu}
        className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
          showMoreMenu
            ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA]'
            : 'bg-transparent text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
        }`}
      >
        <MoreVertical size={19} />
      </button>

      <AnimatePresence>
        {showMoreMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="menu"
            aria-label="Quiz more options"
            className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-52 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl p-1.5 z-40 text-xs space-y-0.5"
          >
            {canEdit && onEdit && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowMoreMenu(false);
                  onEdit(liveItem || item);
                }}
                className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Pencil size={14} className="text-[#3B82F6] shrink-0" />
                <span>Edit</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={handleCopyQuizLink}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              {copiedLinkToast ? (
                <>
                  <Check size={14} className="text-emerald-500 shrink-0" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Link Copied!
                  </span>
                </>
              ) : (
                <>
                  <Copy size={14} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setShowMoreMenu(false);
                setShowReportModal(true);
              }}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Flag size={14} className="text-amber-500 shrink-0" />
              <span>Report</span>
            </button>

            {canDelete && onDelete && (
              <>
                <div className="my-1 border-t border-[#E5E7EB] dark:border-[#1E293B]" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowDeleteConfirmModal(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Trash2 size={14} className="shrink-0" />
                  <span>Delete</span>
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const activeQuestion = questions[currentQuestionIndex] || null;
  const activeQuestionProgressPct =
    questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;
  const isFirstQuestion = currentQuestionIndex === 0;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const showQuizImage = Boolean(coverUrl && isSafeMediaUrl(coverUrl) && coverStatus !== 'error');
  const visibleRelatedQuizzes = showAllRelated ? relatedQuizzes : relatedQuizzes.slice(0, 6);
  const showRelatedSection = loadingRelated || relatedQuizzes.length > 0;

  return (
    <section
      ref={containerTopRef}
      aria-label="Quiz View Section"
      className="w-full max-w-4xl mx-auto pb-12"
    >
      {/* Inline Action Feedback Notice */}
      <AnimatePresence>
        {actionFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2"
          >
            <span>{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="p-0.5 hover:opacity-75 cursor-pointer"
              aria-label="Dismiss notice"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        key={liveItem?.id || 'quiz-view'}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-6"
      >
        {/* 2. Quiz Title (Directly below Navigation Tab) */}
        <header className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug tracking-tight break-words [text-wrap:balance]">
            {liveItem?.title || liveItem?.quiz?.title || 'Untitled Quiz'}
          </h1>

          {/* 3. Like, React, Share, and More Action Icons */}
          <LikeReactShareBar
            item={liveItem || item}
            subTab={subTab}
            itemTitle={liveItem?.title}
            iconOnly={true}
            menuPlacement="bottom"
            extraAction={moreOptionsAction}
          />
        </header>

        {/* 4. Quiz Image (16:9 responsive, rounded, maintains proportions, hidden if unavailable) */}
        {showQuizImage && (
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F1F5F9] dark:bg-[#0B1120] flex items-center justify-center">
            {coverStatus === 'loading' && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[#E5E7EB] dark:bg-[#111827] animate-pulse"
              />
            )}
            <img
              ref={handleCoverImgRef}
              src={coverUrl}
              alt={liveItem?.title || 'Quiz cover image'}
              referrerPolicy="no-referrer"
              onLoad={() => setCoverStatus('loaded')}
              onError={() => setCoverStatus('error')}
              className={`w-full h-full object-contain transition-opacity duration-300 ${
                coverStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        )}

        {/* 5. Quiz Description (+ quiet unboxed metadata) */}
        <div className="space-y-3">
          {/* Unboxed Metadata Row */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span className="text-[#1E293B] dark:text-[#E2E8F0] font-medium">
              By{' '}
              <button
                type="button"
                onClick={() => setShowAuthorProfileModal(true)}
                className="font-semibold text-[#111827] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA] hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
              >
                {authorName}
              </button>
            </span>
            {publishedText && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">Published: {publishedText}</span>
              </>
            )}
            {editedText && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">Edited: {editedText}</span>
              </>
            )}
            {questions.length > 0 && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">
                  {questions.length} {questions.length === 1 ? 'question' : 'questions'}
                </span>
              </>
            )}
          </div>

          {rawDescription && (
            <div className="text-sm sm:text-[15px] text-[#334155] dark:text-[#CBD5E1] space-y-2.5 break-words">
              {renderDescriptionTokens(rawDescription)}
            </div>
          )}

          <ContentTagsSection
            tags={liveItem?.tags}
            currentItemId={liveItem?.id}
            userId={currentUser?.uid}
            fallbackItems={relatedFallbackItems}
            onSelectTag={onSelectTag}
            onNavigateToTagsPage={onNavigateToTagsPage}
            onSelectRelatedItem={(rel) => {
              if (rel.colName === getCollectionNameFromTab(subTab)) {
                onSelectQuiz(rel.rawItem);
              } else {
                onNavigateToTagsPage?.();
              }
            }}
          />
        </div>

        {/* 6. Interactive Quiz Section */}
        <section
          ref={quizSectionRef}
          aria-label="Interactive Quiz"
          className="bg-white dark:bg-[#111827] rounded-2xl border border-[#E5E7EB] dark:border-[#1E293B] p-4 sm:p-6 space-y-5 shadow-xs"
        >
          {questions.length === 0 ? (
            <div className="py-10 px-4 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] text-center space-y-2 bg-[#F8FAFC] dark:bg-[#0B1120]/60">
              <HelpCircle size={24} className="mx-auto text-[#94A3B8] dark:text-[#64748B]" />
              <p className="text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]">
                No quiz questions available
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Questions have not been added to this quiz yet.
              </p>
            </div>
          ) : !quizSubmitted && activeQuestion ? (
            <form onSubmit={handleSubmitQuiz} className="space-y-5">
              {/* Top Question Numbering & Progress Indicator */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3 text-xs font-semibold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  <span>
                    {currentQuestionIndex + 1} of {questions.length}
                  </span>
                  <span>
                    {answeredCount} of {questions.length} answered
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={currentQuestionIndex + 1}
                  aria-valuemin={1}
                  aria-valuemax={questions.length}
                  aria-label={`Question ${currentQuestionIndex + 1} of ${questions.length}`}
                  className="w-full h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-[#2563EB] dark:bg-[#3B82F6] transition-all duration-200 ease-out"
                    style={{ width: `${activeQuestionProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Active Question Block (A: Question Image -> B: Question Title -> C/D: Radio Options) */}
              <div key={activeQuestion.id || currentQuestionIndex} className="space-y-4">
                {/* A. Question Image */}
                {activeQuestion.imageUrl &&
                  isSafeMediaUrl(activeQuestion.imageUrl) &&
                  !questionImgErrors[activeQuestion.id || String(currentQuestionIndex)] && (
                    <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F1F5F9] dark:bg-[#0B1120] flex items-center justify-center">
                      <img
                        src={activeQuestion.imageUrl}
                        alt={`Question ${currentQuestionIndex + 1} illustration`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setQuestionImgErrors((prev) => ({
                            ...prev,
                            [activeQuestion.id || String(currentQuestionIndex)]: true
                          }))
                        }
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                {/* B. Question Title */}
                <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug whitespace-pre-wrap break-words">
                  {activeQuestion.question}
                </h2>

                {/* C & D. Radio Selection Rows (Answer 1–4) */}
                <div
                  role="radiogroup"
                  aria-label={activeQuestion.question}
                  className="space-y-2.5"
                >
                  {activeQuestion.options.map((optionText, optIdx) => {
                    const isSelected = quizAnswers[currentQuestionIndex] === optIdx;
                    const revealBeforeSubmit =
                      showCorrectBeforeSubmit && optIdx === activeQuestion.correctIndex;
                    const inputId = `quiz-${liveItem?.id || 'q'}-${currentQuestionIndex}-opt-${optIdx}`;

                    return (
                      <label
                        key={optIdx}
                        htmlFor={inputId}
                        className={`relative w-full min-h-[48px] px-4 py-3.5 rounded-xl border flex items-center gap-3.5 transition-all duration-150 cursor-pointer select-none focus-within:ring-2 focus-within:ring-[#3B82F6] ${
                          isSelected
                            ? 'border-[#2563EB] dark:border-[#3B82F6] bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-[#111827] dark:text-[#F8FAFC] ring-1 ring-[#2563EB]/25'
                            : 'border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#1E293B] dark:text-[#E2E8F0] hover:border-[#CBD5E1] dark:hover:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#162032]'
                        }`}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={`quiz-question-${currentQuestionIndex}`}
                          value={optIdx}
                          checked={isSelected}
                          onChange={() => handleSelectAnswer(currentQuestionIndex, optIdx)}
                          className="sr-only"
                        />

                        {/* Left Radio Circle */}
                        <span
                          aria-hidden="true"
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors duration-150 ${
                            isSelected
                              ? 'border-[#2563EB] dark:border-[#60A5FA] bg-[#2563EB] dark:bg-[#3B82F6]'
                              : 'border-[#94A3B8] dark:border-[#475569] bg-white dark:bg-[#0B1120]'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full bg-white transition-transform duration-150 ${
                              isSelected ? 'scale-100' : 'scale-0'
                            }`}
                          />
                        </span>

                        {/* Right Answer Text */}
                        <span className="flex-1 text-left text-sm font-medium leading-relaxed break-words">
                          {optionText}
                        </span>

                        {revealBeforeSubmit && (
                          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                            Correct
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Inline Validation / Submission Errors */}
              {(quizValidationError || quizSubmitError) && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2 flex-wrap"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{quizValidationError || quizSubmitError}</span>
                  </div>
                  {unansweredIndices.length > 0 && unansweredIndices[0] !== currentQuestionIndex && (
                    <button
                      type="button"
                      onClick={() => setCurrentQuestionIndex(unansweredIndices[0])}
                      className="text-xs font-semibold underline cursor-pointer shrink-0"
                    >
                      Go to Question {unansweredIndices[0] + 1}
                    </button>
                  )}
                </div>
              )}

              {/* E. Quiz Navigation (Previous on Left, Next on Right) */}
              {questions.length > 1 && (
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E5E7EB] dark:border-[#1E293B]">
                  <button
                    type="button"
                    disabled={isFirstQuestion}
                    onClick={() => {
                      setQuizValidationError(null);
                      setCurrentQuestionIndex((idx) => Math.max(0, idx - 1));
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F8FAFC] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    <ChevronLeft size={16} />
                    <span>Previous</span>
                  </button>

                  <span className="hidden sm:inline text-xs font-medium text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {currentQuestionIndex + 1} of {questions.length}
                  </span>

                  <button
                    type="button"
                    disabled={isLastQuestion}
                    onClick={() => {
                      setQuizValidationError(null);
                      setCurrentQuestionIndex((idx) =>
                        Math.min(questions.length - 1, idx + 1)
                      );
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F8FAFC] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    <span>Next</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}

              {/* F. Submit Quiz (Available after the final question) */}
              {isLastQuestion && (
                <div className="pt-2 space-y-2.5">
                  {!allQuestionsAnswered && (
                    <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] flex-wrap">
                      <span>
                        Answer all questions before submitting ({unansweredIndices.length} remaining).
                      </span>
                      {unansweredIndices.length > 0 &&
                        unansweredIndices[0] !== currentQuestionIndex && (
                          <button
                            type="button"
                            onClick={() => setCurrentQuestionIndex(unansweredIndices[0])}
                            className="font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                          >
                            Jump to Question {unansweredIndices[0] + 1}
                          </button>
                        )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!allQuestionsAnswered || submittingQuiz}
                    className="w-full sm:w-auto px-6 py-3 min-h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all duration-150 cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    {submittingQuiz ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Submitting Quiz...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        <span>Submit Quiz</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          ) : (
            /* G. Quiz Results */
            <div className="space-y-6">
              {/* Score Summary Card */}
              <div className="p-5 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 dark:bg-[#3B82F6]/15 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                      <Award size={24} />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                        Final Score
                      </p>
                      <p className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F8FAFC] tabular-nums leading-tight">
                        {scoreSummary.correct} / {scoreSummary.total}{' '}
                        <span className="text-base sm:text-lg font-semibold text-[#64748B] dark:text-[#94A3B8]">
                          ({scoreSummary.percentage}%)
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Correct vs Incorrect Counts (with explicit icons + labels) */}
                  <div className="flex items-center gap-5 text-xs sm:text-sm font-semibold tabular-nums">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 size={16} className="shrink-0" />
                      <span>{scoreSummary.correct} Correct</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                      <XCircle size={16} className="shrink-0" />
                      <span>{scoreSummary.incorrect} Incorrect</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap pt-2 border-t border-[#E5E7EB] dark:border-[#1E293B]">
                  {allowRetake && (
                    <button
                      type="button"
                      onClick={handleRetakeQuiz}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <RotateCcw size={15} />
                      <span>Retake Quiz</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleShareResults}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F8FAFC] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Share2 size={15} />
                    <span>Share Results</span>
                  </button>
                </div>
              </div>

              {/* Detailed Question-by-Question Review */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                  Answer Review
                </h3>

                <div className="space-y-4">
                  {questions.map((q, qIdx) => {
                    const userChoice = quizAnswers[qIdx];
                    const isQuestionCorrect = userChoice === q.correctIndex;

                    return (
                      <div
                        key={q.id || qIdx}
                        className="p-4 sm:p-5 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC]/60 dark:bg-[#0B1120]/70 space-y-3.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums">
                          <span className="text-[#64748B] dark:text-[#94A3B8]">
                            {qIdx + 1} of {questions.length}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isQuestionCorrect
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {isQuestionCorrect ? (
                              <>
                                <CheckCircle2 size={14} />
                                <span>Correct</span>
                              </>
                            ) : (
                              <>
                                <XCircle size={14} />
                                <span>Incorrect</span>
                              </>
                            )}
                          </span>
                        </div>

                        {q.imageUrl &&
                          isSafeMediaUrl(q.imageUrl) &&
                          !questionImgErrors[q.id || String(qIdx)] && (
                            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F1F5F9] dark:bg-[#0B1120] flex items-center justify-center">
                              <img
                                src={q.imageUrl}
                                alt={`Question ${qIdx + 1}`}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setQuestionImgErrors((prev) => ({
                                    ...prev,
                                    [q.id || String(qIdx)]: true
                                  }))
                                }
                                className="w-full h-full object-contain"
                              />
                            </div>
                          )}

                        <p className="text-sm sm:text-base font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug whitespace-pre-wrap break-words">
                          {q.question}
                        </p>

                        <div className="space-y-2">
                          {q.options.map((optText, optIdx) => {
                            const isUserSelected = userChoice === optIdx;
                            const isCorrectOption = q.correctIndex === optIdx;

                            let rowClass =
                              'border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-[#475569] dark:text-[#94A3B8]';

                            if (isCorrectOption) {
                              rowClass =
                                'border-emerald-500/70 dark:border-emerald-500/60 bg-emerald-50 dark:bg-emerald-500/12 text-emerald-900 dark:text-emerald-200 font-semibold';
                            } else if (isUserSelected && !isCorrectOption) {
                              rowClass =
                                'border-rose-400/80 dark:border-rose-500/60 bg-rose-50 dark:bg-rose-500/12 text-rose-900 dark:text-rose-200 font-medium';
                            }

                            return (
                              <div
                                key={optIdx}
                                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3 ${rowClass}`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {isCorrectOption ? (
                                    <CheckCircle2
                                      size={16}
                                      className="text-emerald-600 dark:text-emerald-400 shrink-0"
                                    />
                                  ) : isUserSelected ? (
                                    <XCircle
                                      size={16}
                                      className="text-rose-600 dark:text-rose-400 shrink-0"
                                    />
                                  ) : (
                                    <span className="w-4 h-4 rounded-full border border-[#CBD5E1] dark:border-[#475569] shrink-0" />
                                  )}
                                  <span className="break-words">{optText}</span>
                                </div>

                                <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold">
                                  {isUserSelected && (
                                    <span>Your answer</span>
                                  )}
                                  {isCorrectOption && !isUserSelected && (
                                    <span>Correct answer</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {q.explanation && (
                          <div className="p-3 rounded-xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed space-y-1">
                            <p className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                              Explanation
                            </p>
                            <p className="whitespace-pre-wrap break-words">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 7. Related Quizzes Section (Hidden completely if no related quizzes exist) */}
        {showRelatedSection && (
          <section aria-label="Related Quizzes" className="pt-4 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#E5E7EB] dark:border-[#1E293B]">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                  Related Quizzes
                </h2>
                {!loadingRelated && relatedQuizzes.length > 0 && (
                  <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    ({relatedQuizzes.length})
                  </span>
                )}
              </div>

              {!loadingRelated && relatedQuizzes.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllRelated((prev) => !prev)}
                  className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {showAllRelated ? 'Show Less' : `See All (${relatedQuizzes.length})`}
                </button>
              )}
            </div>

            {loadingRelated ? (
              <div className="py-8 flex items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8] gap-2">
                <Loader2 size={16} className="animate-spin text-[#3B82F6]" />
                <span>Loading related quizzes...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleRelatedQuizzes.map((rel) => {
                  const relImg = resolveQuizCover(rel);
                  const relFallback = getCategoryThumbnailSvg(
                    subTab || 'Quizzes',
                    rel.title || 'Quiz',
                    rel.id || ''
                  );
                  const relQuestionsCount = Array.isArray(rel?.quiz?.questions)
                    ? rel.quiz.questions.length
                    : Array.isArray(rel?.questions)
                    ? rel.questions.length
                    : 0;
                  const relDesc = stripMarkupForPlainText(
                    rel?.document || rel?.description || ''
                  );
                  const relDate = formatCompactDate(
                    rel.publishedAt || rel.createdAt || rel.date
                  );
                  const relAuthor =
                    rel._ownerName || rel.ownerName || authorName || 'Quiz Creator';

                  return (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => handleSelectRelated(rel)}
                      className="text-left rounded-2xl border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111827] hover:border-[#CBD5E1] dark:hover:border-[#334155] overflow-hidden flex flex-col justify-between transition-all duration-150 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] shadow-2xs"
                    >
                      <div>
                        <div className="relative w-full aspect-video bg-[#F1F5F9] dark:bg-[#0B1120] overflow-hidden border-b border-[#E5E7EB] dark:border-[#1E293B]">
                          <img
                            src={relImg && isSafeMediaUrl(relImg) ? relImg : relFallback}
                            alt={rel.title || 'Related quiz thumbnail'}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              if (e.currentTarget.src !== relFallback) {
                                e.currentTarget.src = relFallback;
                              }
                            }}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>

                        <div className="p-4 space-y-2">
                          <h3 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors line-clamp-2 leading-snug">
                            {rel.title || rel.quiz?.title || 'Untitled Quiz'}
                          </h3>

                          {relDesc && (
                            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
                              {relDesc}
                            </p>
                          )}

                          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums pt-0.5">
                            <span>
                              {relQuestionsCount}{' '}
                              {relQuestionsCount === 1 ? 'question' : 'questions'}
                            </span>
                            {relDate && (
                              <>
                                <span aria-hidden="true">&middot;</span>
                                <span>{relDate}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="px-4 py-3 border-t border-[#E5E7EB] dark:border-[#1E293B] flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#64748B] dark:text-[#94A3B8] truncate">
                          {relAuthor}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-[#60A5FA] shrink-0 whitespace-nowrap">
                          <span>Take Quiz</span>
                          <ArrowRight
                            size={13}
                            className="transition-transform duration-150 group-hover:translate-x-0.5"
                          />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 8. Comments Section (Below Related Quizzes) */}
        <CommentsSection
          item={liveItem || item}
          subTab={subTab}
          currentUser={currentUser}
          currentUserProfile={currentUserProfile}
          enableSort={true}
          useMoreMenu={true}
          showSendIcon={true}
          className="mt-0 pt-6"
        />
      </motion.div>

      {/* Author Profile Modal */}
      <AnimatePresence>
        {showAuthorProfileModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAuthorProfileModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Author Information"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-center"
            >
              <div className="w-14 h-14 rounded-full bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center mx-auto text-lg font-bold">
                {authorName.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {authorName}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {(authorProfile as any)?.headline ||
                    (authorProfile as any)?.bio ||
                    'Quiz Creator & Contributor'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAuthorProfileModal(false)}
                className="w-full py-2 bg-[#F3F4F6] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#111827] dark:text-[#F8FAFC] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Quiz Modal */}
      <AnimatePresence>
        {showReportModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !reportSubmitting) setShowReportModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Report Quiz"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
                  Report Quiz
                </h3>
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  aria-label="Close report dialog"
                  className="p-1 rounded-lg hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#64748B] dark:text-[#94A3B8] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSubmitReport} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#111827] dark:text-[#F8FAFC]">
                    Reason for reporting
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] text-xs text-[#111827] dark:text-[#F8FAFC]"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#111827] dark:text-[#F8FAFC]">
                    Additional details (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={reportNotes}
                    onChange={(e) => setReportNotes(e.target.value)}
                    placeholder="Provide any additional context..."
                    className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] text-xs text-[#111827] dark:text-[#F8FAFC] resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#1F2937] text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white cursor-pointer flex items-center gap-1.5"
                  >
                    {reportSubmitting && <Loader2 size={13} className="animate-spin" />}
                    <span>Submit Report</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirmModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDeleteConfirmModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Delete Quiz Confirmation"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-center"
            >
              <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <Trash2 size={22} />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
                  Delete Quiz?
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  This action cannot be undone. Are you sure you want to delete this quiz?
                </p>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirmModal(false)}
                  className="flex-1 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#1F2937] text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirmModal(false);
                    onDelete?.(liveItem || item);
                  }}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
