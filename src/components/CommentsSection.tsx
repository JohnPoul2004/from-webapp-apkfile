import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Trash2,
  Loader2,
  Heart,
  Reply,
  Pencil,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  MoreHorizontal,
  Copy,
  Send,
  SlidersHorizontal
} from 'lucide-react';
import {
  collection,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  query,
  orderBy,
  onSnapshot,
  getDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firestoreHelper';
import { getCompactDateTime, getRelativeTime } from '../utils/dateHelper';
import { UserProfile } from '../types';

interface CommentItem {
  id: string;
  text: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userPhotoUrl?: string;
  createdAt?: any;
  updatedAt?: any;
  parentId?: string | null;
  likesCount?: number;
  likedUsers?: Record<string, boolean>;
}

interface CommentsSectionProps {
  item: any;
  subTab?: string;
  className?: string;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  hideAvatars?: boolean;
  enableSort?: boolean;
  useMoreMenu?: boolean;
  showSendIcon?: boolean;
}

export const getCollectionNameFromTab = (subTab?: string): string => {
  if (!subTab) return 'videos';
  const lower = subTab.toLowerCase();
  if (lower.includes('page')) return 'pages';
  if (lower.includes('event')) return 'events';
  if (lower.includes('short')) return 'shorts';
  if (lower.includes('video')) return 'videos';
  if (lower.includes('news') || lower.includes('showbiz')) return 'showbizNews';
  if (lower.includes('photo')) return 'photos';
  if (lower.includes('poll')) return 'polls';
  if (lower.includes('quiz')) return 'quiz';
  if (lower.includes('product') || lower.includes('shopping')) return 'products';
  return 'videos';
};

const PAGE_SIZE = 5;

const getUserInitials = (name: string) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

export default function CommentsSection({
  item,
  subTab,
  className = '',
  currentUser: propCurrentUser,
  currentUserProfile: propCurrentUserProfile,
  hideAvatars = false,
  enableSort = false,
  useMoreMenu = false,
  showSendIcon = false
}: CommentsSectionProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingComments, setIsLoadingComments] = useState(true);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [authWarning, setAuthWarning] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [userProfilePhotos, setUserProfilePhotos] = useState<Record<string, string>>({});
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'relevant'>('newest');
  const [openMenuCommentId, setOpenMenuCommentId] = useState<string | null>(null);
  const [copiedCommentId, setCopiedCommentId] = useState<string | null>(null);

  // Reply state
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const activeAuthUser = propCurrentUser || auth.currentUser;
  const isAuthenticated = Boolean(activeAuthUser?.uid);
  const currentUid = activeAuthUser?.uid || '';

  const currentUserName =
    propCurrentUserProfile?.fullName ||
    propCurrentUserProfile?.username ||
    activeAuthUser?.displayName ||
    activeAuthUser?.email?.split('@')[0] ||
    'Guest User';

  const currentUserPhoto =
    propCurrentUserProfile?.photoURL ||
    activeAuthUser?.photoURL ||
    (currentUid ? userProfilePhotos[currentUid] : '') ||
    '';

  const ownerUid = item?._ownerUid || item?.ownerUid || item?.userId || item?.ownerId || currentUid;
  const colName = getCollectionNameFromTab(item?.subTab || subTab);
  const itemId = item?.id;

  // Reset pagination when item changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setReplyingToId(null);
    setEditingId(null);
    setAuthWarning(null);
    setOpenMenuCommentId(null);
  }, [itemId]);

  // Close per-comment dropdown on outside click / Escape
  useEffect(() => {
    if (!openMenuCommentId) return;
    const handleDocClick = () => setOpenMenuCommentId(null);
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuCommentId(null);
    };
    document.addEventListener('click', handleDocClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('click', handleDocClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuCommentId]);

  // Listen for current user's profile picture from Firestore if not in props
  useEffect(() => {
    if (!currentUid) return;
    const userDocRef = doc(db, 'users', currentUid);
    const unsub = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data?.photoURL) {
            setUserProfilePhotos((prev) => ({
              ...prev,
              [currentUid]: data.photoURL
            }));
          }
        }
      },
      () => {
        // Ignore silent profile fetch error
      }
    );
    return () => unsub();
  }, [currentUid]);

  // Real-time comments listener
  useEffect(() => {
    if (!itemId || !ownerUid) {
      setComments([]);
      setIsLoadingComments(false);
      return;
    }

    const path = `users/${ownerUid}/${colName}/${itemId}/comments`;
    const commentsRef = collection(db, 'users', ownerUid, colName, itemId, 'comments');
    const q = query(commentsRef, orderBy('createdAt', 'desc'));

    setIsLoadingComments(true);
    setCommentsError(null);

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const loaded: CommentItem[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommentItem, 'id'>)
        }));
        setComments(loaded);
        setIsLoadingComments(false);
        setCommentsError(null);

        const uniqueUids = Array.from(new Set(loaded.map((c) => c.userId).filter(Boolean)));
        uniqueUids.forEach(async (uid) => {
          if (!userProfilePhotos[uid]) {
            try {
              const uDoc = await getDoc(doc(db, 'users', uid));
              if (uDoc.exists()) {
                const uData = uDoc.data();
                if (uData?.photoURL) {
                  setUserProfilePhotos((prev) => ({
                    ...prev,
                    [uid]: uData.photoURL
                  }));
                }
              }
            } catch {
              // Ignore profile lookup errors
            }
          }
        });
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, path);
        setCommentsError('Unable to load comments right now.');
        setIsLoadingComments(false);
      }
    );

    return () => unsubscribe();
  }, [itemId, ownerUid, colName, retryKey]);

  const repliesByParentId = useMemo(() => {
    const map: Record<string, CommentItem[]> = {};
    comments.forEach((c) => {
      if (c.parentId) {
        if (!map[c.parentId]) map[c.parentId] = [];
        map[c.parentId].push(c);
      }
    });
    // Sort replies oldest-first chronologically
    Object.keys(map).forEach((pid) => {
      map[pid].sort((a, b) => {
        const aMs = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
        const bMs = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
        return aMs - bMs;
      });
    });
    return map;
  }, [comments]);

  const topLevelComments = useMemo(() => {
    const base = comments.filter((c) => !c.parentId);
    if (!enableSort || sortBy === 'newest') {
      return base;
    }
    const getMs = (c: CommentItem) =>
      c.createdAt?.toDate ? c.createdAt.toDate().getTime() : c.createdAt ? Number(new Date(c.createdAt)) || 0 : 0;
    if (sortBy === 'oldest') {
      return [...base].sort((a, b) => getMs(a) - getMs(b));
    }
    // 'relevant': likes + 2 * replies, tie-break by newest
    return [...base].sort((a, b) => {
      const aScore = (a.likesCount || 0) + (repliesByParentId[a.id]?.length || 0) * 2;
      const bScore = (b.likesCount || 0) + (repliesByParentId[b.id]?.length || 0) * 2;
      if (bScore !== aScore) return bScore - aScore;
      return getMs(b) - getMs(a);
    });
  }, [comments, enableSort, sortBy, repliesByParentId]);

  const visibleTopLevelComments = useMemo(
    () => topLevelComments.slice(0, visibleCount),
    [topLevelComments, visibleCount]
  );

  const requireAuth = (): boolean => {
    if (!isAuthenticated) {
      setAuthWarning('Please sign in to post, reply, or react to comments.');
      return false;
    }
    setAuthWarning(null);
    return true;
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const trimmed = newCommentText.trim();
    if (!trimmed || !itemId || !ownerUid || isSubmitting) return;

    setIsSubmitting(true);
    const path = `users/${ownerUid}/${colName}/${itemId}/comments`;

    try {
      const commentsRef = collection(db, 'users', ownerUid, colName, itemId, 'comments');
      await addDoc(commentsRef, {
        text: trimmed,
        userId: currentUid,
        userName: currentUserName,
        userEmail: activeAuthUser?.email || '',
        userPhotoUrl: currentUserPhoto,
        parentId: null,
        likesCount: 0,
        likedUsers: {},
        createdAt: serverTimestamp()
      });
      setNewCommentText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
      setAuthWarning('Failed to post comment. Please check your connection or permissions.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const trimmed = replyText.trim();
    if (!trimmed || !itemId || !ownerUid || isSubmittingReply) return;

    setIsSubmittingReply(true);
    const path = `users/${ownerUid}/${colName}/${itemId}/comments`;

    try {
      const commentsRef = collection(db, 'users', ownerUid, colName, itemId, 'comments');
      await addDoc(commentsRef, {
        text: trimmed,
        userId: currentUid,
        userName: currentUserName,
        userEmail: activeAuthUser?.email || '',
        userPhotoUrl: currentUserPhoto,
        parentId,
        likesCount: 0,
        likedUsers: {},
        createdAt: serverTimestamp()
      });
      setReplyText('');
      setReplyingToId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
      setAuthWarning('Failed to post reply.');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleToggleLikeComment = async (comment: CommentItem) => {
    if (!requireAuth() || !itemId || !ownerUid) return;
    const prevLiked = Boolean(comment.likedUsers?.[currentUid]);
    const nextLiked = !prevLiked;
    const currentCount = typeof comment.likesCount === 'number' ? comment.likesCount : 0;
    const nextCount = nextLiked ? currentCount + 1 : Math.max(0, currentCount - 1);
    const updatedLikedUsers = { ...(comment.likedUsers || {}), [currentUid]: nextLiked };

    const path = `users/${ownerUid}/${colName}/${itemId}/comments/${comment.id}`;
    try {
      await updateDoc(doc(db, 'users', ownerUid, colName, itemId, 'comments', comment.id), {
        likesCount: nextCount,
        likedUsers: updatedLikedUsers
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!requireAuth() || !itemId || !ownerUid) return;
    const trimmed = editingText.trim();
    if (!trimmed || isSavingEdit) return;

    setIsSavingEdit(true);
    const path = `users/${ownerUid}/${colName}/${itemId}/comments/${commentId}`;
    try {
      await updateDoc(doc(db, 'users', ownerUid, colName, itemId, 'comments', commentId), {
        text: trimmed,
        updatedAt: serverTimestamp()
      });
      setEditingId(null);
      setEditingText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
      setAuthWarning('Failed to update comment.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!requireAuth() || !itemId || !ownerUid || !commentId) return;

    const path = `users/${ownerUid}/${colName}/${itemId}/comments/${commentId}`;
    try {
      await deleteDoc(doc(db, 'users', ownerUid, colName, itemId, 'comments', commentId));
      // Clean up direct replies if any
      const childReplies = repliesByParentId[commentId] || [];
      for (const reply of childReplies) {
        await deleteDoc(doc(db, 'users', ownerUid, colName, itemId, 'comments', reply.id)).catch(() => {});
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const renderCommentNode = (comment: CommentItem, isReply = false) => {
    const canModify = Boolean(currentUid && comment.userId === currentUid);
    const canDelete = Boolean(currentUid && (comment.userId === currentUid || ownerUid === currentUid));
    const isLiked = Boolean(currentUid && comment.likedUsers?.[currentUid]);
    const likesCount = typeof comment.likesCount === 'number' ? comment.likesCount : 0;
    const isEditing = editingId === comment.id;
    const isReplying = replyingToId === comment.id;

    const resolvedPhoto =
      userProfilePhotos[comment.userId] ||
      comment.userPhotoUrl ||
      (comment.userId === currentUid ? currentUserPhoto : '');

    const compactDateTime = getCompactDateTime(comment.createdAt);
    const relativeTime = getRelativeTime(comment.createdAt) || 'Just now';
    const childReplies = isReply ? [] : repliesByParentId[comment.id] || [];

    return (
      <div key={comment.id} className={isReply ? 'pt-3' : 'py-4 first:pt-2'}>
        <div className="flex items-start gap-3">
          {!hideAvatars && (
            resolvedPhoto ? (
              <img
                src={resolvedPhoto}
                alt={comment.userName}
                referrerPolicy="no-referrer"
                className={`${
                  isReply ? 'w-7 h-7' : 'w-9 h-9'
                } rounded-full object-cover shrink-0 border border-[#E5E7EB] dark:border-[#374151]`}
              />
            ) : (
              <div
                className={`${
                  isReply ? 'w-7 h-7 text-[11px]' : 'w-9 h-9 text-xs'
                } rounded-full bg-[#1E293B] text-[#F8FAFC] font-semibold flex items-center justify-center shrink-0 border border-[#334155]`}
              >
                {getUserInitials(comment.userName)}
              </div>
            )
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="text-xs sm:text-[13px] font-semibold text-[#111827] dark:text-[#F8FAFC] truncate">
                  {comment.userName}
                </span>
                <span
                  title={compactDateTime || relativeTime}
                  className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] tabular-nums"
                >
                  {compactDateTime || relativeTime}
                </span>
                {comment.updatedAt && (
                  <span className="text-[10px] text-[#9CA3AF] dark:text-[#64748B]">(edited)</span>
                )}
              </div>

              {!isEditing && (useMoreMenu || canModify || canDelete) && (
                useMoreMenu ? (
                  <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuCommentId((prev) => (prev === comment.id ? null : comment.id))
                      }
                      title="Comment options"
                      aria-label="Comment options"
                      aria-expanded={openMenuCommentId === comment.id}
                      className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
                    >
                      <MoreHorizontal size={15} />
                    </button>

                    {openMenuCommentId === comment.id && (
                      <div
                        role="menu"
                        className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-xl shadow-xl p-1 z-30 text-xs space-y-0.5"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={async () => {
                            try {
                              await navigator.clipboard?.writeText(comment.text);
                              setCopiedCommentId(comment.id);
                              setTimeout(() => setCopiedCommentId(null), 1500);
                            } catch {
                              // ignore clipboard failure
                            }
                            setOpenMenuCommentId(null);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2 cursor-pointer"
                        >
                          {copiedCommentId === comment.id ? (
                            <Check size={12} className="text-emerald-500" />
                          ) : (
                            <Copy size={12} className="text-[#64748B] dark:text-[#94A3B8]" />
                          )}
                          <span>{copiedCommentId === comment.id ? 'Copied' : 'Copy text'}</span>
                        </button>
                        {canModify && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuCommentId(null);
                              setEditingId(comment.id);
                              setEditingText(comment.text);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2 cursor-pointer"
                          >
                            <Pencil size={12} className="text-[#3B82F6]" />
                            <span>Edit</span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuCommentId(null);
                              handleDeleteComment(comment.id);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-left font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 size={12} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    {canModify && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(comment.id);
                          setEditingText(comment.text);
                        }}
                        title="Edit comment"
                        aria-label="Edit comment"
                        className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
                      >
                        <Pencil size={12} />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment.id)}
                        title="Delete comment"
                        aria-label="Delete comment"
                        className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#94A3B8] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                )
              )}
            </div>

            {isEditing ? (
              <form onSubmit={(e) => handleSaveEdit(e, comment.id)} className="space-y-2 pt-1">
                <textarea
                  value={editingText}
                  onChange={(e) => setEditingText(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F9FAFB] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#3B82F6] resize-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={!editingText.trim() || isSavingEdit}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer disabled:opacity-45"
                  >
                    {isSavingEdit ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setEditingText('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
                  >
                    <X size={12} />
                    <span>Cancel</span>
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-xs sm:text-sm text-[#374151] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-wrap break-words">
                {comment.text}
              </p>
            )}

            {/* Comment Actions: Like + Reply */}
            {!isEditing && (
              <div className="flex items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => handleToggleLikeComment(comment)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded ${
                    isLiked
                      ? 'text-rose-500 dark:text-rose-400 font-semibold'
                      : 'text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <Heart size={13} className={isLiked ? 'fill-rose-500 text-rose-500' : ''} />
                  <span className="tabular-nums">{likesCount > 0 ? likesCount : 'Like'}</span>
                </button>

                {!isReply && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!requireAuth()) return;
                      if (isReplying) {
                        setReplyingToId(null);
                        setReplyText('');
                      } else {
                        setReplyingToId(comment.id);
                        setReplyText('');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
                  >
                    <Reply size={13} />
                    <span>Reply</span>
                  </button>
                )}
              </div>
            )}

            {/* Inline Reply Composer */}
            {isReplying && !isReply && (
              <form
                onSubmit={(e) => handleAddReply(e, comment.id)}
                className="flex items-start gap-2.5 pt-2.5"
              >
                {!hideAvatars && (
                  currentUserPhoto ? (
                    <img
                      src={currentUserPhoto}
                      alt={currentUserName}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover shrink-0 border border-[#E5E7EB] dark:border-[#374151]"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-[#1E293B] text-[#F8FAFC] text-[11px] font-semibold flex items-center justify-center shrink-0">
                      {getUserInitials(currentUserName)}
                    </div>
                  )
                )}
                <div className="flex-1 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${comment.userName}...`}
                    autoFocus
                    className="flex-1 px-3 py-1.5 text-xs bg-[#F9FAFB] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-[#111827] dark:text-[#F8FAFC] placeholder:text-[#9CA3AF] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="submit"
                      disabled={!replyText.trim() || isSubmittingReply}
                      className="px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45"
                    >
                      {isSubmittingReply ? 'Posting...' : 'Reply'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingToId(null);
                        setReplyText('');
                      }}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Nested Replies with Left Indentation */}
            {childReplies.length > 0 && (
              <div className="mt-3 pl-4 sm:pl-6 border-l border-[#E5E7EB] dark:border-[#1E293B] space-y-1">
                {childReplies.map((reply) => renderCommentNode(reply, true))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const hasMoreTopLevel = visibleCount < topLevelComments.length;
  const remainingCount = topLevelComments.length - visibleCount;

  return (
    <section
      aria-label="Comments section"
      className={`pt-5 border-t border-[#E5E7EB] dark:border-[#1E293B] space-y-5 ${className}`}
    >
      {/* Comments Heading & Total Count + Optional Sort */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <MessageSquare size={18} className="text-[#4B5563] dark:text-[#94A3B8]" />
          <h3 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
            Comments
          </h3>
          <span className="text-xs font-semibold text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
            ({comments.length})
          </span>
        </div>

        {enableSort && (
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <SlidersHorizontal size={13} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'relevant')}
              aria-label="Sort comments"
              className="bg-[#F1F5F9] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-lg px-2.5 py-1 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="relevant">Most Relevant</option>
            </select>
          </div>
        )}
      </div>

      {/* Authentication Notice if Unauthenticated */}
      {authWarning && (
        <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{authWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setAuthWarning(null)}
            className="p-0.5 hover:opacity-75 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Comment Input Area */}
      <form onSubmit={handleAddComment} className="flex items-start gap-3">
        {!hideAvatars && (
          currentUserPhoto ? (
            <img
              src={currentUserPhoto}
              alt={currentUserName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#E5E7EB] dark:border-[#374151]"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#1E293B] text-[#F8FAFC] text-xs font-semibold flex items-center justify-center shrink-0 border border-[#334155]">
              {getUserInitials(currentUserName)}
            </div>
          )
        )}

        <div className="flex-1 space-y-2">
          <textarea
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            placeholder="Write a comment..."
            aria-label="Write a comment"
            rows={2}
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#F9FAFB] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-[#111827] dark:text-[#F8FAFC] placeholder:text-[#9CA3AF] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#3B82F6] transition-all resize-y min-h-[44px]"
          />
          <div className="flex items-center justify-end gap-2">
            {newCommentText.trim().length > 0 && (
              <button
                type="button"
                onClick={() => setNewCommentText('')}
                disabled={isSubmitting}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={!newCommentText.trim() || isSubmitting}
              aria-label="Post Comment"
              className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5 active:scale-[0.98]"
            >
              {isSubmitting ? (
                <Loader2 size={13} className="animate-spin" />
              ) : showSendIcon ? (
                <Send size={13} />
              ) : null}
              <span>Post Comment</span>
            </button>
          </div>
        </div>
      </form>

      {/* Comments List / Loading / Error / Empty */}
      {isLoadingComments ? (
        <div className="py-8 flex items-center justify-center text-[#6B7280] dark:text-[#94A3B8] text-xs gap-2">
          <Loader2 size={16} className="animate-spin text-[#3B82F6]" />
          <span>Loading comments...</span>
        </div>
      ) : commentsError ? (
        <div className="py-6 px-4 rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-center space-y-2.5">
          <AlertCircle size={20} className="mx-auto text-rose-500" />
          <p className="text-xs font-medium text-rose-700 dark:text-rose-300">{commentsError}</p>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <RefreshCw size={12} />
            <span>Retry</span>
          </button>
        </div>
      ) : topLevelComments.length === 0 ? (
        <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B]">
          <MessageSquare
            size={22}
            className="mx-auto text-[#9CA3AF] dark:text-[#64748B] mb-2"
          />
          <p className="text-xs sm:text-sm font-semibold text-[#374151] dark:text-[#CBD5E1]">
            No comments yet
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-0.5">
            Be the first to share your thoughts on this{' '}
            {colName === 'pages'
              ? 'page'
              : colName === 'events'
              ? 'event'
              : colName === 'showbizNews'
              ? 'article'
              : colName === 'photos'
              ? 'photo'
              : colName === 'polls'
              ? 'poll'
              : colName === 'quiz'
              ? 'quiz'
              : colName === 'products'
              ? 'product'
              : 'video'}
            .
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5E7EB] dark:divide-[#1E293B]">
          {visibleTopLevelComments.map((comment) => renderCommentNode(comment, false))}

          {hasMoreTopLevel && (
            <div className="pt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] bg-[#F3F4F6] dark:bg-[#111827] hover:bg-[#E5E7EB] dark:hover:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] transition-colors cursor-pointer tabular-nums"
              >
                <ChevronDown size={14} />
                <span>Load More Comments ({remainingCount} more)</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
