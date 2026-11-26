import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, Trash2, User, Loader2, Sparkles } from 'lucide-react';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  onSnapshot,
  getDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firestoreHelper';
import { UserProfile } from '../types';

interface CommentItem {
  id: string;
  text: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userPhotoUrl?: string;
  createdAt?: any;
}

interface CommentsSectionProps {
  item: any;
  subTab?: string;
  className?: string;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
}

export const getCollectionNameFromTab = (subTab?: string): string => {
  if (!subTab) return 'videos';
  const lower = subTab.toLowerCase();
  if (lower.includes('video')) return 'videos';
  if (lower.includes('short')) return 'shorts';
  if (lower.includes('news') || lower.includes('showbiz')) return 'showbizNews';
  if (lower.includes('photo')) return 'photos';
  if (lower.includes('poll')) return 'polls';
  if (lower.includes('quiz')) return 'quiz';
  if (lower.includes('product') || lower.includes('shopping')) return 'products';
  return 'videos';
};

const formatCommentTime = (createdAt: any) => {
  if (!createdAt) return 'Just now';
  let date: Date;

  if (createdAt?.toDate && typeof createdAt.toDate === 'function') {
    date = createdAt.toDate();
  } else if (createdAt instanceof Date) {
    date = createdAt;
  } else if (typeof createdAt === 'number' || typeof createdAt === 'string') {
    date = new Date(createdAt);
  } else {
    return 'Just now';
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 30) return 'Just now';
  if (diffSecs < 60) return `${diffSecs}s ago`;
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  });
};

export default function CommentsSection({
  item,
  subTab,
  className = '',
  currentUser: propCurrentUser,
  currentUserProfile: propCurrentUserProfile
}: CommentsSectionProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingComments, setIsLoadingComments] = useState(true);
  const [userProfilePhotos, setUserProfilePhotos] = useState<Record<string, string>>({});

  const activeAuthUser = propCurrentUser || auth.currentUser;
  const currentUid = activeAuthUser?.uid || 'anonymous';
  
  // Current user display name & active profile picture
  const currentUserName =
    propCurrentUserProfile?.fullName ||
    propCurrentUserProfile?.username ||
    activeAuthUser?.displayName ||
    activeAuthUser?.email?.split('@')[0] ||
    'Guest User';

  const currentUserPhoto =
    propCurrentUserProfile?.photoURL ||
    activeAuthUser?.photoURL ||
    userProfilePhotos[currentUid] ||
    '';

  const ownerUid = item?.userId || item?.ownerId || currentUid;
  const colName = getCollectionNameFromTab(item?.subTab || subTab);
  const itemId = item?.id;

  // Listen for current user's profile picture from Firestore if not in props
  useEffect(() => {
    if (!currentUid || currentUid === 'anonymous') return;
    const userDocRef = doc(db, 'users', currentUid);
    const unsub = onSnapshot(userDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data?.photoURL) {
          setUserProfilePhotos((prev) => ({
            ...prev,
            [currentUid]: data.photoURL
          }));
        }
      }
    }, () => {
      // Ignore errors silently for guest users
    });
    return () => unsub();
  }, [currentUid]);

  // Firestore real-time comments listener
  useEffect(() => {
    if (!itemId) {
      setIsLoadingComments(false);
      return;
    }

    const path = `users/${ownerUid}/${colName}/${itemId}/comments`;
    const commentsRef = collection(db, 'users', ownerUid, colName, itemId, 'comments');
    const q = query(commentsRef, orderBy('createdAt', 'desc'));

    setIsLoadingComments(true);

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const loaded: CommentItem[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommentItem, 'id'>)
        }));
        setComments(loaded);
        setIsLoadingComments(false);

        // Fetch up-to-date profile pictures for commentators if not cached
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
              // Ignore profile fetch failure
            }
          }
        });
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, path);
        setIsLoadingComments(false);
      }
    );

    return () => unsubscribe();
  }, [itemId, ownerUid, colName]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCommentText.trim();
    if (!trimmed || !itemId || isSubmitting) return;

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
        createdAt: serverTimestamp()
      });

      setNewCommentText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!itemId || !commentId) return;

    const path = `users/${ownerUid}/${colName}/${itemId}/comments/${commentId}`;
    try {
      await deleteDoc(doc(db, 'users', ownerUid, colName, itemId, 'comments', commentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const getUserInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className={`mt-6 pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-4 ${className}`}>
      {/* Comments Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare size={18} className="text-zinc-700 dark:text-zinc-300" />
          <h4 className="text-sm font-extrabold text-zinc-900 dark:text-white tracking-tight">
            Comments
          </h4>
          <span className="text-xs font-bold text-zinc-600 dark:text-white bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full border border-zinc-200 dark:border-zinc-700">
            {comments.length}
          </span>
        </div>
      </div>

      {/* New Comment Input Box with Current User Profile Picture */}
      <form onSubmit={handleAddComment} className="flex gap-2.5 items-start">
        {currentUserPhoto ? (
          <img
            src={currentUserPhoto}
            alt={currentUserName}
            className="w-9 h-9 rounded-full object-cover shrink-0 shadow-xs border border-amber-500/40 ring-2 ring-amber-500/20"
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-500 to-amber-600 text-zinc-950 text-xs font-black flex items-center justify-center shrink-0 shadow-xs ring-2 ring-amber-500/20">
            {getUserInitials(currentUserName)}
          </div>
        )}
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            placeholder={`Comment as ${currentUserName}...`}
            className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:bg-white dark:focus:bg-zinc-800 transition-all text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
          />
          <button
            type="submit"
            disabled={!newCommentText.trim() || isSubmitting}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-zinc-950 text-xs font-black rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed shrink-0 shadow-xs active:scale-98"
          >
            {isSubmitting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <>
                <Send size={13} />
                <span className="hidden sm:inline">Post</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Comments List */}
      {isLoadingComments ? (
        <div className="py-6 flex items-center justify-center text-zinc-400 text-xs gap-2">
          <Loader2 size={16} className="animate-spin text-amber-500" />
          <span>Loading comments...</span>
        </div>
      ) : comments.length === 0 ? (
        <div className="py-6 text-center bg-zinc-50/50 dark:bg-zinc-800/30 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 p-4">
          <MessageSquare size={24} className="mx-auto text-zinc-300 dark:text-zinc-600 mb-1.5" />
          <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">No comments yet</p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
            Be the first to share your thoughts on this!
          </p>
        </div>
      ) : (
        <div className="space-y-3 pt-1 max-h-80 overflow-y-auto pr-1">
          {comments.map((comment) => {
            const canDelete =
              comment.userId === currentUid || ownerUid === currentUid;

            // Resolve real-time or cached profile picture
            const resolvedPhoto =
              userProfilePhotos[comment.userId] ||
              comment.userPhotoUrl ||
              (comment.userId === currentUid ? currentUserPhoto : '');

            return (
              <div
                key={comment.id}
                className="p-3.5 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100/80 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/60 rounded-2xl transition-colors flex items-start justify-between gap-3 group"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {resolvedPhoto ? (
                    <img
                      src={resolvedPhoto}
                      alt={comment.userName}
                      className="w-8 h-8 rounded-full object-cover shrink-0 border border-zinc-200 dark:border-zinc-700 shadow-2xs"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 text-xs font-black flex items-center justify-center shrink-0 shadow-2xs">
                      {getUserInitials(comment.userName)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                        {comment.userName}
                      </span>
                      <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                        &bull; {formatCommentTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-700 dark:text-white leading-relaxed break-words font-sans">
                      {comment.text}
                    </p>
                  </div>
                </div>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDeleteComment(comment.id)}
                    className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                    title="Delete comment"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
