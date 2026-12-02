import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MoreVertical,
  Eye,
  Pencil,
  Copy,
  Check,
  Share2,
  ExternalLink,
  Flag,
  Trash2,
  X,
  Image as ImageIcon,
  Loader2,
  CheckCircle,
  AlertCircle,
  Calendar,
  Clock,
  Vote,
  BarChart3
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
import {
  parseDate,
  getRelativeTime,
  formatViewDateTime,
  getPublishedAndEditedDateTime
} from '../utils/dateHelper';
import { getLocalItems, saveLocalItem } from '../utils/firestoreHelper';
import { getUserCollaborationRole } from '../utils/collaborationHelper';
import { logActivity } from '../utils/activityLogger';
import LikeReactShareBar from './LikeReactShareBar';
import CommentsSection, { getCollectionNameFromTab } from './CommentsSection';
import ContentTagsSection from './ContentTagsSection';

interface PollViewerProps {
  item: any;
  subTab: SubTab;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  relatedFallbackItems?: any[];
  onSelectPoll: (pollItem: any) => void;
  onEdit?: (pollItem: any) => void;
  onDelete?: (pollItem: any) => void;
  onSelectTag?: (tag: string) => void;
  onNavigateToTagsPage?: (tag?: string) => void;
}

const REPORT_REASONS = [
  'Misleading or inaccurate poll question/options',
  'Copyright or attribution concern',
  'Inappropriate or policy-violating content',
  'Spam or duplicate poll',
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

const resolvePollCover = (item: any): string => {
  if (!item) return '';
  const candidates = [
    item.coverPhoto,
    item.photo,
    item.imageUrl,
    item.image,
    item.thumbnail,
    item.poll?.coverPhoto
  ];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim()) {
      return cand.trim();
    }
  }
  return '';
};

const stripMarkupForDescription = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .trim();
};

const resolvePollStatus = (pollRecord: any): 'Active' | 'Closed' | 'Upcoming' => {
  if (!pollRecord) return 'Active';
  const rawStatus = String(pollRecord.pollStatus || pollRecord.status || '').toLowerCase();
  if (rawStatus === 'closed' || rawStatus === 'expired' || rawStatus === 'ended') {
    return 'Closed';
  }
  if (rawStatus === 'upcoming' || rawStatus === 'scheduled') {
    return 'Upcoming';
  }
  const openRaw = pollRecord.opensAt || pollRecord.startsAt || pollRecord.poll?.opensAt;
  if (openRaw) {
    const openDate = parseDate(openRaw);
    if (openDate && openDate.getTime() > Date.now()) {
      return 'Upcoming';
    }
  }
  const closeRaw = pollRecord.expiresAt || pollRecord.closingDate || pollRecord.poll?.expiresAt || pollRecord.poll?.closingDate;
  if (closeRaw) {
    const expDate = parseDate(closeRaw);
    if (expDate && expDate.getTime() <= Date.now()) {
      return 'Closed';
    }
  }
  return 'Active';
};

export default function PollViewer({
  item,
  subTab,
  currentUser,
  currentUserProfile,
  relatedFallbackItems = [],
  onSelectPoll,
  onEdit,
  onDelete,
  onSelectTag,
  onNavigateToTagsPage
}: PollViewerProps) {
  const containerTopRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const coverUrl = useMemo(() => resolvePollCover(item), [item]);
  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'error'>(
    coverUrl ? 'loading' : 'error'
  );

  // Live poll state synced with Firestore
  const [liveItem, setLiveItem] = useState<any>(item);
  const [pollDataState, setPollDataState] = useState<any>(
    item?.poll || { question: item?.title || '', options: item?.options || [] }
  );
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [userVotedOptions, setUserVotedOptions] = useState<string[]>([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [votingSubmitting, setVotingSubmitting] = useState(false);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [previewResults, setPreviewResults] = useState(false);

  // Related Polls limit ("See All")
  const [showAllRelated, setShowAllRelated] = useState(false);

  // More dropdown & Modals
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copiedLinkToast, setCopiedLinkToast] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showAuthorProfileModal, setShowAuthorProfileModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);

  // Report state
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNotes, setReportNotes] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Author & Related Polls
  const [authorName, setAuthorName] = useState<string>(
    item?._ownerName || item?.ownerName || 'Community Member'
  );
  const [authorProfile, setAuthorProfile] = useState<Partial<UserProfile> | null>(null);
  const [relatedPolls, setRelatedPolls] = useState<any[]>([]);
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

  const isMultipleChoice = Boolean(
    pollDataState?.allowMultiple || pollDataState?.multipleChoice || liveItem?.allowMultiple
  );
  const allowMultipleVotesPerUser = Boolean(
    pollDataState?.allowMultipleVotes || pollDataState?.allowRepeatVotes
  );

  // Poll status calculation
  const pollStatus = useMemo(() => resolvePollStatus(liveItem), [liveItem]);

  const closingDateText = useMemo(() => {
    const raw =
      liveItem?.expiresAt ||
      liveItem?.closingDate ||
      pollDataState?.expiresAt ||
      pollDataState?.closingDate;
    const parsed = parseDate(raw);
    return parsed ? formatViewDateTime(parsed) : '';
  }, [liveItem, pollDataState]);

  const openingDateText = useMemo(() => {
    const raw = liveItem?.opensAt || liveItem?.startsAt || pollDataState?.opensAt;
    const parsed = parseDate(raw);
    return parsed ? formatViewDateTime(parsed) : '';
  }, [liveItem, pollDataState]);

  // Published & Edited strings
  const { publishedText, editedText } = useMemo(
    () => getPublishedAndEditedDateTime(liveItem),
    [liveItem]
  );

  // Helper to hydrate vote status from a poll record
  const syncVoteStateFromRecord = (record: any) => {
    const uidKey = activeUid || 'guest';
    const votedMap = record?.votedUsers;
    let storedIds: string[] = [];

    if (votedMap && typeof votedMap === 'object' && votedMap[uidKey]) {
      const rawVal = votedMap[uidKey];
      storedIds = Array.isArray(rawVal) ? rawVal.map(String) : [String(rawVal)];
    } else if (typeof window !== 'undefined' && record?.id) {
      try {
        const localSaved = window.localStorage.getItem(`dmm_poll_vote_${record.id}_${uidKey}`);
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          if (Array.isArray(parsed)) storedIds = parsed.map(String);
        }
      } catch {
        // Ignore storage read failure
      }
    }

    if (storedIds.length > 0 && !allowMultipleVotesPerUser) {
      setHasVoted(true);
      setUserVotedOptions(storedIds);
      setSelectedOptions(storedIds);
    } else {
      setHasVoted(false);
      setUserVotedOptions([]);
      setSelectedOptions([]);
    }
  };

  // Reset UI states when switching poll item
  useEffect(() => {
    setLiveItem(item);
    setPollDataState(
      item?.poll || { question: item?.title || '', options: item?.options || [] }
    );
    setImageStatus(coverUrl ? 'loading' : 'error');
    setShowMoreMenu(false);
    setShowShareModal(false);
    setShowDetailsModal(false);
    setShowAuthorProfileModal(false);
    setShowReportModal(false);
    setShowDeleteConfirmModal(false);
    setVoteError(null);
    setPreviewResults(false);
    setActionFeedback(null);
    syncVoteStateFromRecord(item);
  }, [item?.id, coverUrl]);

  // Real-time Firestore listener so vote counts and poll settings update automatically
  useEffect(() => {
    if (!item?.id || !ownerUid || item?.isLocalOnly) return;

    const pollDocRef = doc(db, 'users', ownerUid, 'polls', item.id);
    const unsubscribe = onSnapshot(
      pollDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = { id: snap.id, ...snap.data() } as any;
          setLiveItem(data);
          if (data.poll) {
            setPollDataState(data.poll);
          }
          const uidKey = activeUid || 'guest';
          if (data.votedUsers && data.votedUsers[uidKey] && !allowMultipleVotesPerUser) {
            const rawVal = data.votedUsers[uidKey];
            const ids = Array.isArray(rawVal) ? rawVal.map(String) : [String(rawVal)];
            setHasVoted(true);
            setUserVotedOptions(ids);
            setSelectedOptions(ids);
          }
        }
      },
      () => {
        // Keep current item state on snapshot permission/offline error
      }
    );

    return () => unsubscribe();
  }, [item?.id, ownerUid, activeUid, item?.isLocalOnly, allowMultipleVotesPerUser]);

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
      'Community Member';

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
        // Keep fallback
      }
    };

    loadAuthor();
    return () => {
      mounted = false;
    };
  }, [item, ownerUid, activeUid, currentUser, currentUserProfile]);

  // Fetch Related Polls dynamically
  useEffect(() => {
    let mounted = true;
    const loadRelated = async () => {
      setLoadingRelated(true);
      const colName = getCollectionNameFromTab(subTab || 'Polls');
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
          // Local & fallback items remain available
        }
      }

      const list = Array.from(mergedMap.values()).sort((a, b) => {
        const aMs = parseDate(a?.publishedAt || a?.createdAt)?.getTime() ?? 0;
        const bMs = parseDate(b?.publishedAt || b?.createdAt)?.getTime() ?? 0;
        return bMs - aMs;
      });

      if (mounted) {
        setRelatedPolls(list);
        setLoadingRelated(false);
      }
    };

    loadRelated();
    return () => {
      mounted = false;
    };
  }, [item?.id, ownerUid, subTab, relatedFallbackItems]);

  // Voting submission handler connected to Firestore & local persistence
  const handleVoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVoteError(null);

    if (pollStatus !== 'Active') {
      setVoteError(
        pollStatus === 'Upcoming'
          ? 'This poll has not opened yet.'
          : 'This poll is closed and no longer accepts votes.'
      );
      return;
    }

    if (hasVoted && !allowMultipleVotesPerUser) {
      setVoteError('You have already voted in this poll.');
      return;
    }

    if (selectedOptions.length === 0 || votingSubmitting) {
      setVoteError('Please select at least one option before voting.');
      return;
    }

    setVotingSubmitting(true);

    try {
      const uidKey = activeUid || 'guest';
      const currentOptions = Array.isArray(pollDataState?.options) ? pollDataState.options : [];
      const updatedOptions = currentOptions.map((opt: any) => {
        if (selectedOptions.includes(opt.id)) {
          return { ...opt, votes: (Number(opt.votes) || 0) + 1 };
        }
        return opt;
      });

      const newPollData = {
        ...pollDataState,
        options: updatedOptions
      };

      const updatedVotedUsers = {
        ...(liveItem?.votedUsers || {}),
        [uidKey]: isMultipleChoice ? selectedOptions : selectedOptions[0]
      };

      setPollDataState(newPollData);
      setHasVoted(true);
      setUserVotedOptions(selectedOptions);
      setLiveItem((prev: any) => ({
        ...prev,
        poll: newPollData,
        votedUsers: updatedVotedUsers
      }));

      if (typeof window !== 'undefined' && item?.id) {
        try {
          window.localStorage.setItem(
            `dmm_poll_vote_${item.id}_${uidKey}`,
            JSON.stringify(selectedOptions)
          );
        } catch {
          // ignore storage quota
        }
      }

      if (item?.isLocalOnly && ownerUid && item?.id) {
        saveLocalItem(ownerUid, 'polls', {
          ...liveItem,
          poll: newPollData,
          votedUsers: updatedVotedUsers
        });
      } else if (ownerUid && item?.id) {
        const ref = doc(db, 'users', ownerUid, 'polls', item.id);
        await setDoc(
          ref,
          {
            poll: newPollData,
            votedUsers: updatedVotedUsers
          },
          { merge: true }
        );
      }

      await logActivity({
        userId: activeUid || 'anonymous',
        action: 'UPDATE',
        category: 'Polls',
        title: `Voted on Poll "${liveItem?.title || 'Poll'}"`,
        details: `Selected option(s): ${selectedOptions.join(', ')}`,
        section: liveItem?.section,
        status: 'success'
      }).catch(() => {});

      setActionFeedback('Your vote has been recorded.');
      setTimeout(() => setActionFeedback(null), 3200);
    } catch (err: any) {
      setVoteError(err?.message || 'Unable to save your vote right now. Please try again.');
    } finally {
      setVotingSubmitting(false);
    }
  };

  const pollOptionsList = useMemo(() => {
    const rawOpts = pollDataState?.options;
    if (!Array.isArray(rawOpts)) return [];
    return rawOpts.map((opt: any, idx: number) =>
      typeof opt === 'string'
        ? { id: `opt-${idx + 1}`, text: opt, votes: 0 }
        : {
            ...opt,
            id: opt.id || `opt-${idx + 1}`,
            text: opt.text || opt.label || `Option ${idx + 1}`,
            votes: Number(opt.votes) || 0
          }
    );
  }, [pollDataState]);

  const totalVotes = useMemo(() => {
    return pollOptionsList.reduce((sum: number, o: any) => sum + (o.votes || 0), 0);
  }, [pollOptionsList]);

  // Respect poll visibility settings
  const resultsVisibilityMode: 'always' | 'after_vote' | 'after_close' = useMemo(() => {
    if (pollDataState?.resultsVisibility === 'after_close') return 'after_close';
    if (pollDataState?.hideResultsUntilVote || pollDataState?.resultsVisibility === 'after_vote') {
      return 'after_vote';
    }
    if (pollDataState?.showResultsBeforeVote || pollDataState?.resultsVisibility === 'always') {
      return 'always';
    }
    // Default: show results after voting or when poll is closed; allow viewing before vote if votes exist
    return 'after_vote';
  }, [pollDataState]);

  const isResultsAllowedNow = useMemo(() => {
    if (resultsVisibilityMode === 'after_close') {
      return pollStatus === 'Closed';
    }
    if (resultsVisibilityMode === 'after_vote') {
      return hasVoted || pollStatus === 'Closed';
    }
    return true;
  }, [resultsVisibilityMode, hasVoted, pollStatus]);

  const canPreviewResultsBeforeVote = useMemo(() => {
    if (hasVoted || pollStatus !== 'Active') return false;
    if (resultsVisibilityMode === 'after_close') return false;
    if (pollDataState?.hideResultsUntilVote) return false;
    return resultsVisibilityMode === 'always' || totalVotes > 0;
  }, [hasVoted, pollStatus, resultsVisibilityMode, pollDataState?.hideResultsUntilVote, totalVotes]);

  const showResultsBars =
    (hasVoted && isResultsAllowedNow) ||
    (pollStatus === 'Closed' && resultsVisibilityMode !== 'after_close' ? true : pollStatus === 'Closed') ||
    (previewResults && canPreviewResultsBeforeVote);

  const rawDescription = useMemo(() => {
    return stripMarkupForDescription(liveItem?.description || liveItem?.document || '');
  }, [liveItem?.description, liveItem?.document]);

  const renderDescriptionTokens = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n');
    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+|#[a-zA-Z0-9_]+)/g;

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

  const getPollShareUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    return item?.id
      ? `${origin}${pathname}?tab=${encodeURIComponent(subTab || 'Polls')}&item=${encodeURIComponent(item.id)}`
      : typeof window !== 'undefined'
      ? window.location.href
      : '';
  };

  const handleSelectRelated = (relItem: any) => {
    onSelectPoll(relItem);
    if (containerTopRef.current) {
      containerTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyLink = async () => {
    const targetUrl = getPollShareUrl();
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
      setActionFeedback('Poll link copied to clipboard.');
      setTimeout(() => {
        setCopiedLinkToast(false);
        setShowMoreMenu(false);
      }, 900);
      setTimeout(() => setActionFeedback(null), 2800);
    } catch {
      setShowMoreMenu(false);
    }
  };

  const handleSocialShare = (platform: 'facebook' | 'twitter' | 'whatsapp') => {
    const rawUrl = getPollShareUrl();
    const url = encodeURIComponent(rawUrl);
    const text = encodeURIComponent(liveItem?.title || pollDataState?.question || 'Check out this poll!');
    let shareUrl = '';
    if (platform === 'facebook') {
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
    } else if (platform === 'twitter') {
      shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
    } else if (platform === 'whatsapp') {
      shareUrl = `https://api.whatsapp.com/send?text=${text}%20${url}`;
    }
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'noopener,noreferrer');
    }
    logActivity({
      action: 'SHARE',
      category: 'Polls',
      title: `Shared Poll "${liveItem?.title || 'Poll'}" on ${platform}`,
      details: `Shared via ${platform}`,
      section: liveItem?.section,
      userId: activeUid || 'anonymous',
      status: 'info'
    }).catch(() => {});
    setShowShareModal(false);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportSubmitting) return;
    setReportSubmitting(true);
    try {
      await logActivity({
        userId: activeUid || 'anonymous',
        action: 'UPDATE',
        category: 'Polls',
        title: `Reported Poll "${liveItem?.title || 'Poll'}"`,
        details: `${reportReason}${reportNotes.trim() ? ` — ${reportNotes.trim()}` : ''}`,
        section: liveItem?.section,
        status: 'info'
      }).catch(() => {});

      setShowReportModal(false);
      setReportNotes('');
      setActionFeedback('Poll report submitted. Thank you for helping keep content safe.');
      setTimeout(() => setActionFeedback(null), 4000);
    } finally {
      setReportSubmitting(false);
    }
  };

  // More Options Dropdown (4th icon-only button in Engagement Toolbar)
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
        className={`w-9 h-9 rounded-lg bg-transparent flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
          showMoreMenu
            ? 'text-[#2563EB] dark:text-[#60A5FA]'
            : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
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
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            role="menu"
            aria-label="Poll more options"
            className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2.5 w-52 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl p-1.5 z-40 text-xs space-y-0.5"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setShowMoreMenu(false);
                setShowDetailsModal(true);
              }}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Eye size={14} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
              <span>View Poll Details</span>
            </button>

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
                <span>Edit Poll</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={handleCopyLink}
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
                  <span>Copy Poll Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setShowMoreMenu(false);
                setShowShareModal(true);
              }}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Share2 size={14} className="text-[#3B82F6] shrink-0" />
              <span>Share Poll</span>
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
              <span>Report Poll</span>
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
                  <span>Delete Poll</span>
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const hasRelatedSection = loadingRelated || relatedPolls.length > 0;

  return (
    <section
      ref={containerTopRef}
      aria-label="Polls View Section"
      className="w-full max-w-7xl mx-auto pb-12"
    >
      {/* Subtle Feedback Banner */}
      <AnimatePresence>
        {actionFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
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

      {/* Main Responsive Three-Slot Grid:
          Desktop (lg+): Slot 1 (Left Top) + Slot 2 (Right Sidebar) + Slot 3 (Left Bottom)
          Tablet/Mobile (<lg): Slot 1 -> Slot 2 (Related Polls) -> Slot 3 (Comments)
      */}
      <motion.div
        key={item?.id || 'poll-view'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start"
      >
        {/* SLOT 1: Main Column Top — Title -> Engagement Toolbar -> Image -> Author/Dates -> Description -> Interactive Poll */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* 1. Poll Title */}
          <header>
            <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug tracking-tight break-words [text-wrap:balance]">
              {liveItem?.title || pollDataState?.question || 'Untitled Poll'}
            </h1>
          </header>

          {/* 2. Like, React, Share, and More Action Icons (Directly below Poll Title, Icon-Only) */}
          <LikeReactShareBar
            item={liveItem || item}
            subTab={subTab}
            itemTitle={liveItem?.title}
            iconOnly={true}
            menuPlacement="bottom"
            extraAction={moreOptionsAction}
          />

          {/* 3. Poll Image (Hidden completely when no image URL is provided; preserves aspect ratio) */}
          {coverUrl && isSafeMediaUrl(coverUrl) && (
            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F1F5F9] dark:bg-[#0B1120] shadow-xs flex items-center justify-center">
              {imageStatus === 'loading' && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#E5E7EB] dark:bg-[#111827] animate-pulse"
                />
              )}
              {imageStatus === 'error' ? (
                <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
                  <div className="w-11 h-11 rounded-xl bg-white/80 dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]">
                    <ImageIcon size={20} />
                  </div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Poll image could not be loaded
                  </p>
                </div>
              ) : (
                <img
                  src={coverUrl}
                  alt={liveItem?.title || 'Poll featured image'}
                  referrerPolicy="no-referrer"
                  onLoad={() => setImageStatus('loaded')}
                  onError={() => setImageStatus('error')}
                  className={`w-full h-full object-contain transition-opacity duration-300 ${
                    imageStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
            </div>
          )}

          {/* Author, Published & Edited Information (Clean Text-Only Metadata) */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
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
          </div>

          {/* 4. Poll Description (Clickable links & hashtags, paragraph formatting) */}
          {rawDescription && (
            <div className="text-sm text-[#334155] dark:text-[#CBD5E1] space-y-2 break-words">
              {renderDescriptionTokens(rawDescription)}
            </div>
          )}

          {/* 5. Interactive Poll Voting Section */}
          <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#E5E7EB] dark:border-[#1E293B] p-5 sm:p-6 space-y-5 shadow-xs">
            {/* Poll Header: Question, Status, Schedule, Votes Count */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center flex-wrap gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                      pollStatus === 'Active'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                        : pollStatus === 'Upcoming'
                        ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20'
                        : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20'
                    }`}
                  >
                    {pollStatus}
                  </span>

                  {isMultipleChoice && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]">
                      Multiple Choice
                    </span>
                  )}

                  {pollStatus === 'Upcoming' && openingDateText && (
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1 tabular-nums">
                      <Clock size={13} />
                      <span>Opens: {openingDateText}</span>
                    </span>
                  )}

                  {closingDateText && (
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1 tabular-nums">
                      <Calendar size={13} />
                      <span>
                        {pollStatus === 'Closed' ? 'Closed:' : 'Closes:'} {closingDateText}
                      </span>
                    </span>
                  )}
                </div>

                <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] bg-[#F1F5F9] dark:bg-[#0B1120] px-2.5 py-1 rounded-full tabular-nums border border-[#E5E7EB] dark:border-[#1E293B]">
                  {totalVotes.toLocaleString()} {totalVotes === 1 ? 'vote' : 'votes'}
                </span>
              </div>

              <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug flex items-start gap-2.5">
                <Vote size={19} className="text-[#3B82F6] shrink-0 mt-0.5" />
                <span>{pollDataState?.question || liveItem?.title || 'Cast Your Vote'}</span>
              </h2>
            </div>

            {/* Empty Poll State */}
            {pollOptionsList.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] text-center space-y-1.5 bg-[#F8FAFC] dark:bg-[#0B1120]/60">
                <Vote size={22} className="mx-auto text-[#94A3B8] dark:text-[#64748B]" />
                <p className="text-xs sm:text-sm font-semibold text-[#334155] dark:text-[#CBD5E1]">
                  No poll options available
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Options have not been configured for this poll yet.
                </p>
              </div>
            ) : pollStatus === 'Upcoming' ? (
              /* Upcoming Poll State */
              <div className="space-y-3">
                <div className="space-y-2 opacity-75">
                  {pollOptionsList.map((opt: any) => (
                    <div
                      key={opt.id}
                      className="w-full p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs sm:text-sm font-medium text-[#475569] dark:text-[#94A3B8] flex items-center gap-3"
                    >
                      <span
                        className={`w-4 h-4 ${
                          isMultipleChoice ? 'rounded' : 'rounded-full'
                        } border border-[#94A3B8]/50 shrink-0`}
                      />
                      <span>{opt.text}</span>
                    </div>
                  ))}
                </div>
                <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/25 text-xs font-medium text-sky-800 dark:text-sky-300 flex items-center justify-center gap-2">
                  <Clock size={14} />
                  <span>
                    Voting opens{openingDateText ? ` on ${openingDateText}` : ' soon'}.
                  </span>
                </div>
              </div>
            ) : (
              /* Active / Voted / Closed Poll Form */
              <form onSubmit={handleVoteSubmit} className="space-y-3.5">
                <div className="space-y-2.5" role={isMultipleChoice ? 'group' : 'radiogroup'} aria-label={pollDataState?.question || 'Poll options'}>
                  {pollOptionsList.map((opt: any) => {
                    const optVotes = opt.votes || 0;
                    const pct = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                    const isSelected = selectedOptions.includes(opt.id);
                    const isUserVote = userVotedOptions.includes(opt.id);
                    const isLocked = pollStatus !== 'Active' || (hasVoted && !allowMultipleVotesPerUser);

                    return (
                      <motion.button
                        key={opt.id}
                        type="button"
                        disabled={isLocked}
                        whileTap={!isLocked ? { scale: 0.99 } : undefined}
                        onClick={() => {
                          if (isLocked) return;
                          setVoteError(null);
                          if (isMultipleChoice) {
                            setSelectedOptions((prev) =>
                              prev.includes(opt.id)
                                ? prev.filter((id) => id !== opt.id)
                                : [...prev, opt.id]
                            );
                          } else {
                            setSelectedOptions([opt.id]);
                          }
                        }}
                        aria-pressed={isSelected}
                        className={`w-full p-3.5 sm:p-4 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all duration-200 relative overflow-hidden flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                          isLocked ? 'cursor-default' : 'cursor-pointer'
                        } ${
                          isSelected || isUserVote
                            ? 'border-[#3B82F6] bg-[#3B82F6]/8 dark:bg-[#3B82F6]/12 text-[#111827] dark:text-[#F8FAFC] ring-1 ring-[#3B82F6]/30'
                            : 'border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#334155] dark:text-[#CBD5E1] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                        }`}
                      >
                        {/* Animated Result Progress Bar */}
                        {showResultsBars && (
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                            className={`absolute inset-y-0 left-0 pointer-events-none ${
                              isUserVote || isSelected
                                ? 'bg-[#3B82F6]/18 dark:bg-[#3B82F6]/28'
                                : 'bg-[#94A3B8]/12 dark:bg-[#334155]/35'
                            }`}
                          />
                        )}

                        <span className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                          {/* Radio or Checkbox Indicator */}
                          {isMultipleChoice ? (
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                isSelected || isUserVote
                                  ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                  : 'border-[#94A3B8] dark:border-[#475569]'
                              }`}
                            >
                              {(isSelected || isUserVote) && <Check size={11} />}
                            </span>
                          ) : (
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                isSelected || isUserVote
                                  ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                                  : 'border-[#94A3B8] dark:border-[#475569]'
                              }`}
                            >
                              {(isSelected || isUserVote) && (
                                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                              )}
                            </span>
                          )}

                          <span className="flex flex-col min-w-0">
                            <span className="font-semibold break-words flex items-center gap-2 flex-wrap">
                              <span>{opt.text}</span>
                              {hasVoted && isUserVote && (
                                <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA]">
                                  Your vote
                                </span>
                              )}
                            </span>
                            {(opt.image || opt.imageUrl) &&
                              isSafeMediaUrl(opt.image || opt.imageUrl) && (
                                <img
                                  src={opt.image || opt.imageUrl}
                                  alt={opt.text || 'Poll option image'}
                                  referrerPolicy="no-referrer"
                                  className="w-24 h-14 object-cover rounded-lg mt-2 border border-[#E5E7EB] dark:border-[#1E293B]"
                                />
                              )}
                          </span>
                        </span>

                        {showResultsBars && (
                          <span className="relative z-10 text-xs font-bold text-[#111827] dark:text-[#E2E8F0] tabular-nums shrink-0 text-right">
                            {pct}%{' '}
                            <span className="font-medium text-[#64748B] dark:text-[#94A3B8]">
                              ({optVotes.toLocaleString()})
                            </span>
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Error Feedback */}
                {voteError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{voteError}</span>
                  </div>
                )}

                {/* Vote Controls / Post-Vote / Closed Banner */}
                {pollStatus === 'Active' ? (
                  <div className="pt-1 flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {(!hasVoted || allowMultipleVotesPerUser) && (
                        <button
                          type="submit"
                          disabled={selectedOptions.length === 0 || votingSubmitting}
                          className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold shadow-xs transition-all duration-200 cursor-pointer flex items-center gap-2 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                        >
                          {votingSubmitting ? (
                            <>
                              <Loader2 size={15} className="animate-spin" />
                              <span>Submitting...</span>
                            </>
                          ) : (
                            <>
                              <Vote size={15} />
                              <span>Vote</span>
                            </>
                          )}
                        </button>
                      )}

                      {hasVoted && (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle size={15} />
                          <span>
                            {isResultsAllowedNow
                              ? 'Your vote has been recorded'
                              : 'Vote recorded · Results will appear once the poll closes'}
                          </span>
                        </span>
                      )}
                    </div>

                    {canPreviewResultsBeforeVote && (
                      <button
                        type="button"
                        onClick={() => setPreviewResults((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <BarChart3 size={14} />
                        <span>{previewResults ? 'Hide Results' : 'View Results'}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] text-xs font-medium text-[#475569] dark:text-[#94A3B8] text-center">
                    This poll is closed and no longer accepts votes.
                  </div>
                )}
              </form>
            )}
          </div>

          {/* View Contents Tags Section */}
          <ContentTagsSection
            tags={liveItem?.tags}
            currentItemId={liveItem?.id}
            userId={currentUser?.uid}
            fallbackItems={relatedFallbackItems}
            onSelectTag={onSelectTag}
            onNavigateToTagsPage={onNavigateToTagsPage}
            onSelectRelatedItem={(rel) => {
              if (rel.colName === getCollectionNameFromTab(subTab)) {
                onSelectPoll(rel.rawItem);
              } else {
                onNavigateToTagsPage?.();
              }
            }}
          />
        </div>

        {/* SLOT 2: Right Sidebar on Desktop / Below Poll Results & Above Comments on Tablet & Mobile — Related Polls */}
        {hasRelatedSection && (
          <aside
            aria-label="Related Polls"
            className="lg:col-span-4 lg:row-span-2 lg:col-start-9 lg:row-start-1 min-w-0 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB] dark:border-[#1E293B]">
              <h2 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                Related Polls
              </h2>
              {!loadingRelated && relatedPolls.length > 0 && (
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {relatedPolls.length}
                </span>
              )}
            </div>

            {loadingRelated ? (
              <div className="py-8 flex items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8] gap-2">
                <Loader2 size={15} className="animate-spin text-[#3B82F6]" />
                <span>Loading related polls...</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {(showAllRelated ? relatedPolls : relatedPolls.slice(0, 5)).map((rel) => {
                  const relImg = resolvePollCover(rel);
                  const hasRelImg = Boolean(relImg && isSafeMediaUrl(relImg));
                  const relDate = formatCompactDate(rel.publishedAt || rel.createdAt || rel.date);
                  const relStatus = resolvePollStatus(rel);

                  return (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => handleSelectRelated(rel)}
                      className="w-full text-left flex items-start gap-3 p-2 -mx-2 rounded-xl hover:bg-[#F3F4F6] dark:hover:bg-[#111827] transition-colors duration-200 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                    >
                      {/* Thumbnail on left — hidden if related poll does not have an image */}
                      {hasRelImg && (
                        <div className="relative w-24 h-16 rounded-lg overflow-hidden bg-[#E5E7EB] dark:bg-[#0B1120] shrink-0 border border-[#E5E7EB] dark:border-[#1E293B]">
                          <img
                            src={relImg}
                            alt={rel.title || 'Related poll thumbnail'}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1">
                        <h3 className="text-xs sm:text-[13px] font-semibold text-[#111827] dark:text-[#F8FAFC] line-clamp-2 group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors leading-snug">
                          {rel.title || rel.poll?.question || 'Untitled Poll'}
                        </h3>

                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                              relStatus === 'Active'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : relStatus === 'Upcoming'
                                ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                                : 'bg-slate-500/10 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {relStatus}
                          </span>
                          {relDate && (
                            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                              {relDate}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {relatedPolls.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllRelated((prev) => !prev)}
                    className="w-full py-2 text-center text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    {showAllRelated ? 'Show Less' : `See All (${relatedPolls.length})`}
                  </button>
                )}
              </div>
            )}
          </aside>
        )}

        {/* SLOT 3: Left Column Bottom (Desktop) / Below Related Polls (Tablet & Mobile) — Comments */}
        <div className="lg:col-span-8 lg:col-start-1 min-w-0">
          <CommentsSection
            item={liveItem || item}
            subTab={subTab}
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            enableSort={true}
            useMoreMenu={true}
            showSendIcon={true}
            className="mt-0 pt-5"
          />
        </div>
      </motion.div>

      {/* View Poll Details Modal */}
      <AnimatePresence>
        {showDetailsModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDetailsModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Poll Details"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-md bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                    Poll Details
                  </h4>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 line-clamp-1">
                    {liveItem?.title || pollDataState?.question || 'Untitled Poll'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetailsModal(false)}
                  aria-label="Close details dialog"
                  className="p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <dl className="divide-y divide-[#E5E7EB] dark:divide-[#1E293B] text-xs">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Author</dt>
                  <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                    {authorName}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Status</dt>
                  <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                    {pollStatus}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Total Votes</dt>
                  <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right tabular-nums">
                    {totalVotes.toLocaleString()}
                  </dd>
                </div>
                {publishedText && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Published</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right tabular-nums">
                      {publishedText}
                    </dd>
                  </div>
                )}
                {editedText && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Last Edited</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right tabular-nums">
                      {editedText}
                    </dd>
                  </div>
                )}
                {closingDateText && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">
                      {pollStatus === 'Closed' ? 'Closed' : 'Closes'}
                    </dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right tabular-nums">
                      {closingDateText}
                    </dd>
                  </div>
                )}
                {liveItem?.section && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Section</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                      {liveItem.section}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowDetailsModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Share Poll Modal (triggered from More Options -> Share Poll) */}
      <AnimatePresence>
        {showShareModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowShareModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Share Poll"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-sm bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                  Share Poll
                </h4>
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  aria-label="Close share dialog"
                  className="p-1 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#3B82F6] text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    {copiedLinkToast ? (
                      <Check size={15} className="text-emerald-500" />
                    ) : (
                      <Copy size={15} className="text-[#64748B] dark:text-[#94A3B8]" />
                    )}
                    <span>{copiedLinkToast ? 'Link Copied!' : 'Copy Poll Link'}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSocialShare('facebook')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#3B82F6] text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <ExternalLink size={15} className="text-[#3B82F6]" />
                  <span>Share on Facebook</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSocialShare('twitter')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#3B82F6] text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <ExternalLink size={15} className="text-sky-500" />
                  <span>Share on Twitter / X</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSocialShare('whatsapp')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#3B82F6] text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <ExternalLink size={15} className="text-emerald-500" />
                  <span>Share on WhatsApp</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
                    'Community Creator & Contributor'}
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

      {/* Report Modal */}
      <AnimatePresence>
        {showReportModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowReportModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Report Poll"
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
                  Report Poll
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
            aria-label="Delete Poll Confirmation"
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
                  Delete Poll?
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  This action cannot be undone. Are you sure you want to delete this poll?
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
