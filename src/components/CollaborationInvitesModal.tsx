import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Users,
  Mail,
  Check,
  CheckCircle2,
  XCircle,
  Clock,
  Pencil,
  Eye,
  ExternalLink,
  AlertCircle,
  Loader2,
  Send,
  Trash2
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { CollaborationInvite, CollaborationStatus } from '../types';
import {
  MAX_COLLABORATION_INVITES,
  loadCollaborationInvitesForUser,
  respondToCollaborationInvite,
  cancelSentCollaborationInvite,
  dismissIncomingCollaborationInvite,
  normalizeEmail
} from '../utils/collaborationHelper';
import { getRelativeTime } from '../utils/dateHelper';

interface CollaborationInvitesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: FirebaseUser;
  onOpenSharedItem?: (invite: CollaborationInvite) => void;
  onNotice?: (msg: string) => void;
}

export default function CollaborationInvitesModal({
  isOpen,
  onClose,
  currentUser,
  onOpenSharedItem,
  onNotice
}: CollaborationInvitesModalProps) {
  const [activeTab, setActiveTab] = useState<'incoming' | 'sent'>('incoming');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Accepted' | 'Declined'>('All');
  const [incomingInvites, setIncomingInvites] = useState<CollaborationInvite[]>([]);
  const [sentInvites, setSentInvites] = useState<CollaborationInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const refreshInvites = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const { incoming, sent } = await loadCollaborationInvitesForUser(
        currentUser.uid,
        currentUser.email
      );
      setIncomingInvites(incoming);
      setSentInvites(sent);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load collaborations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    refreshInvites();
    const onUpdated = () => refreshInvites();
    window.addEventListener('collaborations_updated', onUpdated);
    return () => window.removeEventListener('collaborations_updated', onUpdated);
  }, [isOpen, currentUser?.uid, currentUser?.email]);

  const acceptedCount = useMemo(
    () => incomingInvites.filter((i) => i.status === 'Accepted').length,
    [incomingInvites]
  );
  const pendingCount = useMemo(
    () => incomingInvites.filter((i) => i.status === 'Pending').length,
    [incomingInvites]
  );
  const declinedCount = useMemo(
    () => incomingInvites.filter((i) => i.status === 'Declined').length,
    [incomingInvites]
  );

  const isLimitReached = acceptedCount >= MAX_COLLABORATION_INVITES;
  const sentPendingCount = useMemo(
    () => sentInvites.filter((i) => i.status === 'Pending').length,
    [sentInvites]
  );
  const sentAcceptedCount = useMemo(
    () => sentInvites.filter((i) => i.status === 'Accepted').length,
    [sentInvites]
  );
  const sentDeclinedCount = useMemo(
    () => sentInvites.filter((i) => i.status === 'Declined').length,
    [sentInvites]
  );
  const isSentLimitReached = sentPendingCount >= MAX_COLLABORATION_INVITES;

  const displayedList = useMemo(() => {
    const source = activeTab === 'incoming' ? incomingInvites : sentInvites;
    if (statusFilter === 'All') return source;
    return source.filter((inv) => inv.status === statusFilter);
  }, [activeTab, statusFilter, incomingInvites, sentInvites]);

  const handleDecision = async (invite: CollaborationInvite, decision: CollaborationStatus) => {
    if (invite.status === decision) return;
    setErrorMsg('');
    setProcessingId(invite.id);
    try {
      const result = await respondToCollaborationInvite({
        invite,
        decision,
        responderUid: currentUser.uid,
        responderEmail: currentUser.email
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'Unable to update collaboration status.');
        return;
      }
      if (result.updatedInvite) {
        const updated = result.updatedInvite;
        setIncomingInvites((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setSentInvites((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      }
      await refreshInvites();
      if (onNotice) {
        onNotice(
          decision === 'Accepted'
            ? `Accepted ${invite.role} collaboration for "${invite.itemTitle}".`
            : decision === 'Declined'
            ? `Declined collaboration invite for "${invite.itemTitle}".`
            : `Updated collaboration status for "${invite.itemTitle}" to Pending.`
        );
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelSent = async (invite: CollaborationInvite) => {
    setErrorMsg('');
    setProcessingId(invite.id);
    try {
      await cancelSentCollaborationInvite(invite, currentUser.uid);
      await refreshInvites();
      if (onNotice) {
        onNotice(`Canceled collaboration email invite to ${invite.collaboratorEmail}.`);
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleDismissIncoming = async (invite: CollaborationInvite) => {
    setErrorMsg('');
    setProcessingId(invite.id);
    try {
      await dismissIncomingCollaborationInvite(invite, currentUser.uid);
      await refreshInvites();
    } finally {
      setProcessingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 bg-zinc-50/80 dark:bg-zinc-900 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Users size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-zinc-50">
                  Collaboration Emails
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                    (activeTab === 'incoming' ? isLimitReached : isSentLimitReached)
                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                  }`}
                >
                  {activeTab === 'incoming'
                    ? `${acceptedCount} / ${MAX_COLLABORATION_INVITES} Accepted Invites`
                    : `${sentPendingCount} / ${MAX_COLLABORATION_INVITES} Pending Email Invites`}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {activeTab === 'incoming'
                  ? `Accept or decline collaboration email invites as Editor or Viewer (${MAX_COLLABORATION_INVITES} invites limit)`
                  : `Send up to ${MAX_COLLABORATION_INVITES} pending collaboration email invites; already accepted or declined collaborations have no limit`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer shrink-0"
            aria-label="Close collaborations modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Account & Tab Controls */}
        <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0 bg-white dark:bg-zinc-900">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('incoming')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'incoming'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 shadow-2xs'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Mail size={13} />
              <span>Inbox ({incomingInvites.length})</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-black">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sent')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'sent'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 shadow-2xs'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Send size={13} />
              <span>Sent ({sentInvites.length})</span>
              {sentPendingCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-indigo-500 text-white text-[10px] font-black">
                  {sentPendingCount}/{MAX_COLLABORATION_INVITES}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto">
            {(['All', 'Pending', 'Accepted', 'Declined'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-indigo-600 text-white'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Error / Limit Warning */}
        {(errorMsg ||
          (activeTab === 'incoming' && isLimitReached) ||
          (activeTab === 'sent' && isSentLimitReached)) && (
          <div className="mx-5 mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2 shrink-0">
            <AlertCircle size={15} className="shrink-0 text-rose-600 dark:text-rose-400" />
            <span>
              {errorMsg ||
                (activeTab === 'sent'
                  ? `Limit of ${MAX_COLLABORATION_INVITES} pending collaboration email invites reached. Cancel a pending invite below or wait for recipients to accept or decline.`
                  : `Maximum limit of ${MAX_COLLABORATION_INVITES} accepted invites reached. Leave an existing invite before accepting new ones.`)}
            </span>
          </div>
        )}

        {/* Invites List Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 min-h-[240px]">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-zinc-400 gap-2">
              <Loader2 size={24} className="animate-spin text-indigo-500" />
              <span className="text-xs font-semibold">Loading collaboration emails...</span>
            </div>
          ) : displayedList.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-2">
              <Mail size={28} className="mx-auto text-zinc-400" />
              <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                {activeTab === 'incoming'
                  ? 'No collaboration email invites found'
                  : 'No sent collaboration invites yet'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                {activeTab === 'incoming'
                  ? `Invitations sent to ${normalizeEmail(currentUser.email) || 'your email'} appear here. You can accept or decline up to ${MAX_COLLABORATION_INVITES} invites.`
                  : `Send up to ${MAX_COLLABORATION_INVITES} pending collaboration email invites in Create or Edit Content Full Section (already accepted or declined collaborations have no limit).`}
              </p>
            </div>
          ) : (
            displayedList.map((invite) => {
              const isPending = invite.status === 'Pending';
              const isAccepted = invite.status === 'Accepted';
              const isDeclined = invite.status === 'Declined';
              const isProcessing = processingId === invite.id;

              return (
                <div
                  key={invite.id}
                  className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 space-y-3 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {invite.coverPhoto ? (
                        <img
                          src={invite.coverPhoto}
                          alt={invite.itemTitle}
                          className="w-12 h-12 rounded-xl object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-sm shrink-0">
                          {(invite.itemTitle || 'C').slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-zinc-200/80 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200">
                            {invite.section} · {invite.subTab}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black inline-flex items-center gap-1 border ${
                              invite.role === 'Editor'
                                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            }`}
                          >
                            {invite.role === 'Editor' ? <Pencil size={10} /> : <Eye size={10} />}
                            <span>{invite.role}</span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 ${
                              isAccepted
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : isDeclined
                                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {isAccepted && <CheckCircle2 size={10} />}
                            {isDeclined && <XCircle size={10} />}
                            {isPending && <Clock size={10} />}
                            <span>{invite.status}</span>
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {invite.itemTitle}
                        </h4>

                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {activeTab === 'incoming' ? (
                            <>
                              From <strong className="text-zinc-700 dark:text-zinc-200">{invite.ownerName}</strong> ({invite.ownerEmail}) ·{' '}
                            </>
                          ) : (
                            <>
                              To <strong className="text-zinc-700 dark:text-zinc-200">{invite.collaboratorEmail}</strong> ·{' '}
                            </>
                          )}
                          Invited {invite.invitedAt ? getRelativeTime(invite.invitedAt) : 'recently'}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    {activeTab === 'incoming' && (
                      <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Accept & Decline Buttons */}
                          <button
                            type="button"
                            disabled={isProcessing || isAccepted || (isLimitReached && !isAccepted)}
                            onClick={() => handleDecision(invite, 'Accepted')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                              isAccepted
                                ? 'bg-emerald-600 text-white opacity-90 cursor-default shadow-2xs'
                                : 'bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white'
                            }`}
                            title={
                              isLimitReached && !isAccepted
                                ? `Maximum of ${MAX_COLLABORATION_INVITES} accepted invites reached`
                                : 'Accept collaboration email'
                            }
                          >
                            {isProcessing ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Check size={13} />
                            )}
                            <span>Accept</span>
                          </button>

                          <button
                            type="button"
                            disabled={isProcessing || isDeclined}
                            onClick={() => handleDecision(invite, 'Declined')}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                              isDeclined
                                ? 'bg-rose-600 text-white border-rose-600 opacity-90 cursor-default shadow-2xs'
                                : 'bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:opacity-50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                            }`}
                            title="Decline collaboration email"
                          >
                            <XCircle size={13} />
                            <span>Decline</span>
                          </button>

                          {/* Collaboration Status (Pending, Accepted, Declined) immediately after Accept and Decline buttons */}
                          <div
                            className="inline-flex items-center p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700"
                            role="group"
                            aria-label={`Collaboration status for ${invite.itemTitle}`}
                          >
                            {(['Pending', 'Accepted', 'Declined'] as const).map((statusOption) => {
                              const isActiveStatus = invite.status === statusOption;
                              const isAcceptBlocked =
                                statusOption === 'Accepted' && isLimitReached && !isAccepted;
                              return (
                                <button
                                  key={statusOption}
                                  type="button"
                                  disabled={isProcessing || isActiveStatus || isAcceptBlocked}
                                  onClick={() => handleDecision(invite, statusOption)}
                                  title={
                                    isAcceptBlocked
                                      ? `Maximum of ${MAX_COLLABORATION_INVITES} accepted invites reached`
                                      : `Set status to ${statusOption}`
                                  }
                                  className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 transition-all ${
                                    isActiveStatus
                                      ? statusOption === 'Accepted'
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : statusOption === 'Declined'
                                        ? 'bg-rose-600 text-white shadow-2xs'
                                        : 'bg-amber-500 text-white shadow-2xs'
                                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer disabled:opacity-40'
                                  }`}
                                >
                                  {statusOption === 'Pending' && <Clock size={10} />}
                                  {statusOption === 'Accepted' && <CheckCircle2 size={10} />}
                                  {statusOption === 'Declined' && <XCircle size={10} />}
                                  <span>{statusOption}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {(isAccepted || isDeclined) && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isAccepted && onOpenSharedItem && (
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenSharedItem(invite);
                                  onClose();
                                }}
                                className="px-3 py-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <ExternalLink size={12} />
                                <span>Open Content</span>
                              </button>
                            )}
                            {isDeclined && (
                              <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => handleDismissIncoming(invite)}
                                className="px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-rose-50 text-zinc-500 hover:text-rose-600 border border-zinc-200 dark:border-zinc-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                title="Remove declined invite from inbox"
                              >
                                <Trash2 size={12} />
                                <span>Remove</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === 'sent' && isPending && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleCancelSent(invite)}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Cancel this pending email invite to free an invite slot"
                        >
                          {isProcessing ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <Trash2 size={12} />
                          )}
                          <span>Cancel Invite</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0 text-[11px] text-zinc-500 dark:text-zinc-400">
              <div className="flex items-center gap-3 flex-wrap">
                {activeTab === 'incoming' ? (
                  <>
                    <span>Accepted: <strong className="text-emerald-600 dark:text-emerald-400">{acceptedCount}</strong></span>
                    <span>Pending: <strong className="text-amber-600 dark:text-amber-400">{pendingCount}</strong></span>
                    <span>Declined: <strong className="text-rose-600 dark:text-rose-400">{declinedCount}</strong></span>
                    <span>• Limit: <strong>{MAX_COLLABORATION_INVITES}</strong> invites max</span>
                  </>
                ) : (
                  <>
                    <span>Pending Email Invites: <strong className="text-indigo-600 dark:text-indigo-400">{sentPendingCount} / {MAX_COLLABORATION_INVITES}</strong></span>
                    <span>Already Accepted: <strong className="text-emerald-600 dark:text-emerald-400">{sentAcceptedCount}</strong></span>
                    <span>Already Declined: <strong className="text-rose-600 dark:text-rose-400">{sentDeclinedCount}</strong></span>
                  </>
                )}
              </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-bold cursor-pointer self-end sm:self-auto"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
