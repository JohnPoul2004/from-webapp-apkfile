import React, { useState, KeyboardEvent } from 'react';
import {
  Users,
  Mail,
  Pencil,
  Eye,
  Send,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Copy,
  Check,
  Globe,
  Layers,
  Calendar,
  MapPin,
  Tag,
  Plus,
  X,
  Loader2,
  Save,
  Rocket,
  AlertTriangle,
  Video,
  Film,
  Image as ImageIcon,
  ShoppingBag,
  BarChart3,
  HelpCircle,
  Newspaper
} from 'lucide-react';
import {
  CollaboratorItem,
  CollaboratorRole,
  CollaborationStatus,
  PageItem,
  EventItem,
  SubTab,
  DashboardSection
} from '../types';
import { MAX_COLLABORATION_INVITES, normalizeEmail } from '../utils/collaborationHelper';
import { getRelativeTime } from '../utils/dateHelper';
import { TagInput } from './TagInput';
import { getVideoThumbnail, getVideoDomain } from '../utils/videoHelper';

/* -------------------------------------------------------------------------- */
/*                                SectionCard                                 */
/* -------------------------------------------------------------------------- */

interface SectionCardProps {
  icon: React.ReactNode;
  iconBgClass?: string;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  id?: string;
}

export function SectionCard({
  icon,
  iconBgClass = 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700',
  title,
  subtitle,
  badge,
  headerRight,
  children,
  id
}: SectionCardProps) {
  return (
    <section
      id={id}
      className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-[20px] p-4 sm:p-6 shadow-2xs space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBgClass}`}>
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
                {title}
              </h2>
              {badge}
            </div>
            {subtitle && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      <div>{children}</div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                           ConfirmActionDialog                              */
/* -------------------------------------------------------------------------- */

interface ConfirmActionDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm Remove',
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel
}: ConfirmActionDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
            }`}
          >
            <AlertTriangle size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="confirm-action-title" className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-50">
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer transition-colors shadow-xs ${
              tone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                           CollaborationsSection                            */
/* -------------------------------------------------------------------------- */

interface CollaborationsSectionProps {
  collaborators: CollaboratorItem[];
  currentUserEmail?: string | null;
  isOwnerUser: boolean;
  editingRole: 'Owner' | CollaboratorRole;
  targetOwnerName: string;
  targetOwnerEmail: string;
  collabEmailInput: string;
  setCollabEmailInput: (val: string) => void;
  collabRoleInput: CollaboratorRole;
  setCollabRoleInput: (role: CollaboratorRole) => void;
  collabError: string;
  setCollabError: (val: string) => void;
  collabStatusFilter: 'All' | CollaborationStatus;
  setCollabStatusFilter: (val: 'All' | CollaborationStatus) => void;
  totalPendingEmailInvitesCount: number;
  isEmailInvitesLimitReached: boolean;
  copiedInviteId: string | null;
  onAddCollaborator: () => void;
  onChangeRole: (id: string, role: CollaboratorRole) => void;
  onRevoke: (id: string) => void;
  onReinvite: (id: string) => void;
  onRemoveRequest: (collab: CollaboratorItem) => void;
  onCopyInvite: (collab: CollaboratorItem) => void;
}

export function CollaborationsSection({
  collaborators,
  currentUserEmail,
  isOwnerUser,
  editingRole,
  targetOwnerName,
  targetOwnerEmail,
  collabEmailInput,
  setCollabEmailInput,
  collabRoleInput,
  setCollabRoleInput,
  collabError,
  setCollabError,
  collabStatusFilter,
  setCollabStatusFilter,
  totalPendingEmailInvitesCount,
  isEmailInvitesLimitReached,
  copiedInviteId,
  onAddCollaborator,
  onChangeRole,
  onRevoke,
  onReinvite,
  onRemoveRequest,
  onCopyInvite
}: CollaborationsSectionProps) {
  const acceptedCollabCount = collaborators.filter((c) => c.status === 'Accepted').length;
  const pendingCollabCount = collaborators.filter((c) => c.status === 'Pending').length;
  const declinedCollabCount = collaborators.filter((c) => c.status === 'Declined').length;
  const editorCollabCount = collaborators.filter((c) => c.role === 'Editor').length;
  const viewerCollabCount = collaborators.filter((c) => c.role === 'Viewer').length;

  const filteredCollaborators =
    collabStatusFilter === 'All'
      ? collaborators
      : collaborators.filter((c) => c.status === collabStatusFilter);

  return (
    <SectionCard
      id="section-collaborations"
      icon={<Users size={18} />}
      iconBgClass="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-800/60"
      title="Collaborations"
      subtitle={`Add and manage contributors as Editor or Viewer (${totalPendingEmailInvitesCount}/${MAX_COLLABORATION_INVITES} pending email invites)`}
      badge={
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
          {collaborators.length} {collaborators.length === 1 ? 'Contributor' : 'Contributors'}
        </span>
      }
    >
      <div className="space-y-4">
        {/* Role Legend */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 flex items-center justify-between">
            <div>
              <div className="font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                <Pencil size={12} />
                <span>Editor ({editorCollabCount})</span>
              </div>
              <p className="text-[11px] text-indigo-700/80 dark:text-indigo-400/80 mt-0.5">
                Can view and edit this content
              </p>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-between">
            <div>
              <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Eye size={12} />
                <span>Viewer ({viewerCollabCount})</span>
              </div>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                Read-only preview and viewing access
              </p>
            </div>
          </div>
        </div>

        {/* Invite Form */}
        {isOwnerUser ? (
          <div className="space-y-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              Invite Collaborator by Email
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Mail
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                />
                <input
                  type="email"
                  value={collabEmailInput}
                  onChange={(e) => {
                    setCollabEmailInput(e.target.value);
                    if (collabError) setCollabError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onAddCollaborator();
                    }
                  }}
                  disabled={isEmailInvitesLimitReached}
                  placeholder={
                    isEmailInvitesLimitReached
                      ? `Pending invite limit (${MAX_COLLABORATION_INVITES}) reached`
                      : 'contributor@example.com'
                  }
                  className="w-full pl-10 pr-3 py-2.5 min-h-[42px] bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center p-1 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 min-h-[42px]">
                  {(['Editor', 'Viewer'] as CollaboratorRole[]).map((roleOpt) => {
                    const isSelected = collabRoleInput === roleOpt;
                    return (
                      <button
                        key={roleOpt}
                        type="button"
                        onClick={() => setCollabRoleInput(roleOpt)}
                        className={`py-1.5 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                          isSelected
                            ? roleOpt === 'Editor'
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'bg-emerald-600 text-white shadow-2xs'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      >
                        {roleOpt === 'Editor' ? <Pencil size={12} /> : <Eye size={12} />}
                        <span>{roleOpt}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={onAddCollaborator}
                  disabled={isEmailInvitesLimitReached}
                  className="px-4 py-2.5 min-h-[42px] rounded-xl bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Send size={13} />
                  <span>Invite</span>
                </button>
              </div>
            </div>

            {collabError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <AlertCircle size={14} className="shrink-0" />
                <span>{collabError}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 text-xs text-indigo-800 dark:text-indigo-200 font-medium">
            Owned by <strong>{targetOwnerName}</strong> ({targetOwnerEmail}). Your access level: <strong>{editingRole}</strong>.
          </div>
        )}

        {/* Filter Tabs */}
        {collaborators.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'All', label: `All (${collaborators.length})` },
                { id: 'Accepted', label: `Accepted (${acceptedCollabCount})` },
                { id: 'Pending', label: `Pending (${pendingCollabCount})` },
                { id: 'Declined', label: `Declined (${declinedCollabCount})` }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCollabStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  collabStatusFilter === tab.id
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Collaborator Cards */}
        {filteredCollaborators.length > 0 ? (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
            {filteredCollaborators.map((collab) => {
              const isCurrentUserInvite = normalizeEmail(currentUserEmail) === normalizeEmail(collab.email);
              const respondedRelative = collab.respondedAt ? getRelativeTime(collab.respondedAt) : '';

              return (
                <div
                  key={collab.id}
                  className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0 ${
                        collab.role === 'Editor' ? 'bg-indigo-600' : 'bg-emerald-600'
                      }`}
                    >
                      {collab.email.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {collab.email}
                        </p>
                        {isCurrentUserInvite && (
                          <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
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
                          <span>
                            {collab.status}
                            {respondedRelative && collab.status !== 'Pending' ? ` · ${respondedRelative}` : ''}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap justify-end shrink-0">
                    {isOwnerUser ? (
                      <select
                        value={collab.role}
                        onChange={(e) => onChangeRole(collab.id, e.target.value as CollaboratorRole)}
                        className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                        aria-label={`Role for ${collab.email}`}
                      >
                        <option value="Editor">Editor</option>
                        <option value="Viewer">Viewer</option>
                      </select>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-zinc-200/80 dark:bg-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-200">
                        {collab.role}
                      </span>
                    )}

                    {collab.status === 'Declined' && isOwnerUser && (
                      <button
                        type="button"
                        onClick={() => onReinvite(collab.id)}
                        className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold cursor-pointer"
                      >
                        Re-invite
                      </button>
                    )}

                    {collab.status === 'Accepted' && isOwnerUser && (
                      <button
                        type="button"
                        onClick={() => onRevoke(collab.id)}
                        className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-zinc-700 dark:text-zinc-300 hover:text-rose-600 text-xs font-semibold cursor-pointer"
                      >
                        Revoke
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onCopyInvite(collab)}
                      className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copiedInviteId === collab.id ? (
                        <>
                          <Check size={12} className="text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span className="hidden sm:inline">Copy</span>
                        </>
                      )}
                    </button>

                    {isOwnerUser && (
                      <button
                        type="button"
                        onClick={() => onRemoveRequest(collab)}
                        className="p-2 min-h-[34px] min-w-[34px] text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                        title="Remove collaborator"
                        aria-label={`Remove ${collab.email}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-700 text-center text-xs text-zinc-500 dark:text-zinc-400">
            {collaborators.length === 0
              ? 'No collaborators added yet. Invite an Editor or Viewer email above.'
              : `No ${collabStatusFilter.toLowerCase()} collaborators found.`}
          </div>
        )}
      </div>
    </SectionCard>
  );
}

/* -------------------------------------------------------------------------- */
/*                       PublishingLocationsSection                           */
/* -------------------------------------------------------------------------- */

interface PublishingLocationsSectionProps {
  publishDate: string;
  setPublishDate: (val: string) => void;
  publishTime: string;
  setPublishTime: (val: string) => void;
  visibility: string;
  setVisibility: (val: string) => void;
  publicationStatus: 'Published' | 'Draft';
  setPublicationStatus: (val: 'Published' | 'Draft') => void;
  pageLocation: string;
  setPageLocation: (val: string) => void;
  eventLocation: string;
  setEventLocation: (val: string) => void;
  userPagesList: PageItem[];
  userEventsList: EventItem[];
}

export function PublishingLocationsSection({
  publishDate,
  setPublishDate,
  publishTime,
  setPublishTime,
  visibility,
  setVisibility,
  publicationStatus,
  setPublicationStatus,
  pageLocation,
  setPageLocation,
  eventLocation,
  setEventLocation,
  userPagesList,
  userEventsList
}: PublishingLocationsSectionProps) {
  return (
    <SectionCard
      id="section-publishing"
      icon={<Globe size={18} />}
      iconBgClass="bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 border-sky-200/80 dark:border-sky-800/60"
      title="Publishing & Locations"
      subtitle="Configure publishing schedule, visibility, publication status, and page or event locations."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Publishing Date */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <Calendar size={13} className="text-zinc-500" />
            <span>Publishing Date</span>
          </label>
          <input
            type="date"
            value={publishDate}
            onChange={(e) => setPublishDate(e.target.value)}
            className="w-full px-3 py-2.5 min-h-[42px] text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
          />
        </div>

        {/* Publishing Time */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <Clock size={13} className="text-zinc-500" />
            <span>Publishing Time</span>
          </label>
          <input
            type="time"
            value={publishTime}
            onChange={(e) => setPublishTime(e.target.value)}
            className="w-full px-3 py-2.5 min-h-[42px] text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
          />
        </div>

        {/* Publication Status */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-zinc-500" />
            <span>Publication Status</span>
          </label>
          <select
            value={publicationStatus}
            onChange={(e) => setPublicationStatus(e.target.value as 'Published' | 'Draft')}
            className="w-full px-3 py-2.5 min-h-[42px] text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium cursor-pointer"
          >
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
        </div>

        {/* Visibility */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <Globe size={13} className="text-zinc-500" />
            <span>Visibility</span>
          </label>
          <select
            value={visibility}
            onChange={(e) => setVisibility(e.target.value)}
            className="w-full px-3 py-2.5 min-h-[42px] text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium cursor-pointer"
          >
            <option value="Public">Public</option>
            <option value="Private">Private</option>
            <option value="Unlisted">Unlisted</option>
          </select>
        </div>

        {/* Page Location */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <Layers size={13} className="text-zinc-500" />
            <span>Page Location</span>
          </label>
          <select
            value={pageLocation}
            onChange={(e) => setPageLocation(e.target.value)}
            className="w-full px-3 py-2.5 min-h-[42px] text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium cursor-pointer"
          >
            <option value="None / General">None / General</option>
            {userPagesList.map((p) => {
              const handle = p.username || p.pageUsername;
              return (
                <option key={p.id} value={p.title}>
                  {p.title}
                  {handle ? ` (@${handle.replace(/^@/, '')})` : ''}
                </option>
              );
            })}
          </select>
        </div>

        {/* Event Location */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <MapPin size={13} className="text-zinc-500" />
            <span>Event Location</span>
          </label>
          <select
            value={eventLocation}
            onChange={(e) => setEventLocation(e.target.value)}
            className="w-full px-3 py-2.5 min-h-[42px] text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium cursor-pointer"
          >
            <option value="None / General">None / General</option>
            {userEventsList.map((ev) => (
              <option key={ev.id} value={ev.title}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>
      </div>
    </SectionCard>
  );
}

/* -------------------------------------------------------------------------- */
/*                         TagsCustomLabelsSection                            */
/* -------------------------------------------------------------------------- */

interface TagsCustomLabelsSectionProps {
  tags: string[];
  setTags: (tags: string[]) => void;
  customLabels: string[];
  setCustomLabels: (labels: string[]) => void;
  availableSuggestions: string[];
  maxTags: number;
}

const PRESET_CUSTOM_LABELS = ['Featured', 'Exclusive', 'Breaking', 'Trending', 'Editors Pick', 'New Arrival'];

export function TagsCustomLabelsSection({
  tags,
  setTags,
  customLabels,
  setCustomLabels,
  availableSuggestions,
  maxTags
}: TagsCustomLabelsSectionProps) {
  const [labelDraft, setLabelDraft] = useState('');
  const [labelError, setLabelError] = useState('');

  const addCustomLabel = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (cleaned.length > 28) {
      setLabelError('Custom label must be 28 characters or less.');
      return;
    }
    if (customLabels.some((l) => l.toLowerCase() === cleaned.toLowerCase())) {
      setLabelError('This custom label is already added.');
      return;
    }
    if (customLabels.length >= 8) {
      setLabelError('Maximum of 8 custom labels reached.');
      return;
    }
    setLabelError('');
    setCustomLabels([...customLabels, cleaned]);
    setLabelDraft('');
  };

  const handleLabelKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addCustomLabel(labelDraft);
    } else if (e.key === 'Backspace' && !labelDraft && customLabels.length > 0) {
      setCustomLabels(customLabels.slice(0, -1));
    }
  };

  const availablePresets = PRESET_CUSTOM_LABELS.filter(
    (p) => !customLabels.some((l) => l.toLowerCase() === p.toLowerCase())
  );

  return (
    <SectionCard
      id="section-tags-labels"
      icon={<Tag size={18} />}
      iconBgClass="bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200/80 dark:border-amber-800/60"
      title="Tags & Custom Labels"
      subtitle="Organize discoverability with searchable tags and editorial custom labels."
    >
      <div className="space-y-5">
        <TagInput
          tags={tags}
          onChange={setTags}
          availableSuggestions={availableSuggestions}
          maxTags={maxTags}
          label="Tags"
        />

        {/* Custom Labels Manager */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <span>Custom Labels</span>
              <span className="text-[10px] text-zinc-400 font-normal">({customLabels.length}/8)</span>
            </label>
          </div>

          <div className="p-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-xl focus-within:ring-2 focus-within:ring-indigo-500 transition-all flex flex-wrap items-center gap-1.5 min-h-[44px]">
            {customLabels.map((lbl) => (
              <span
                key={lbl}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
              >
                <span>{lbl}</span>
                <button
                  type="button"
                  onClick={() => setCustomLabels(customLabels.filter((x) => x !== lbl))}
                  className="p-0.5 rounded-full hover:bg-indigo-200/60 dark:hover:bg-indigo-800/60 cursor-pointer"
                  aria-label={`Remove label ${lbl}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))}

            {customLabels.length < 8 && (
              <div className="flex items-center gap-1.5 flex-1 min-w-[150px]">
                <input
                  type="text"
                  value={labelDraft}
                  onChange={(e) => {
                    setLabelDraft(e.target.value);
                    if (labelError) setLabelError('');
                  }}
                  onKeyDown={handleLabelKeyDown}
                  placeholder={customLabels.length === 0 ? 'Add custom label (e.g. Featured) and press Enter...' : 'Add label...'}
                  className="w-full bg-transparent px-1.5 py-1 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none font-medium"
                />
                {labelDraft.trim() && (
                  <button
                    type="button"
                    onClick={() => addCustomLabel(labelDraft)}
                    className="px-2.5 py-1 bg-zinc-900 dark:bg-indigo-600 text-white rounded-lg text-[11px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                  >
                    <Plus size={12} />
                    <span>Add</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {labelError && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{labelError}</p>
          )}

          {availablePresets.length > 0 && customLabels.length < 8 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Quick labels:</span>
              {availablePresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => addCustomLabel(preset)}
                  className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer transition-colors"
                >
                  + {preset}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </SectionCard>
  );
}

/* -------------------------------------------------------------------------- */
/*                           PublishActionSection                             */
/* -------------------------------------------------------------------------- */

interface PublishActionSectionProps {
  isEditing: boolean;
  itemLabel: string;
  publicationStatus: 'Published' | 'Draft';
  visibility: string;
  publishDate: string;
  publishTime: string;
  saving: boolean;
  onPreview: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onCancel: () => void;
}

export function PublishActionSection({
  isEditing,
  itemLabel,
  publicationStatus,
  visibility,
  publishDate,
  publishTime,
  saving,
  onPreview,
  onSaveDraft,
  onPublish,
  onCancel
}: PublishActionSectionProps) {
  return (
    <SectionCard
      id="section-publish"
      icon={<Rocket size={18} />}
      iconBgClass="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60"
      title={isEditing ? `Update & Publish ${itemLabel}` : `Publish ${itemLabel}`}
      subtitle="Preview your entry, save it as a draft, or publish directly to Firestore."
      badge={
        <span
          className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
            publicationStatus === 'Draft'
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
          }`}
        >
          {publicationStatus} · {visibility}
        </span>
      }
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-xs text-zinc-600 dark:text-zinc-400 space-y-1">
          <p className="font-semibold text-zinc-800 dark:text-zinc-200">
            Ready to save to Firestore
          </p>
          <p>
            Schedule: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{publishDate || 'Today'}</span>
            {publishTime ? ` at ${publishTime}` : ''} · Visibility:{' '}
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">{visibility}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-50 cursor-pointer transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onPreview}
            disabled={saving}
            className="px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer transition-colors flex items-center gap-1.5"
          >
            <Eye size={15} />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={onSaveDraft}
            disabled={saving}
            className="px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-100 bg-zinc-200/80 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 disabled:opacity-50 cursor-pointer transition-colors flex items-center gap-1.5"
          >
            <Save size={15} />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            onClick={onPublish}
            disabled={saving}
            className="px-5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-white bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 disabled:opacity-60 cursor-pointer transition-colors flex items-center gap-2 shadow-sm"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{isEditing ? 'Updating...' : 'Publishing...'}</span>
              </>
            ) : (
              <>
                <Rocket size={15} />
                <span>{isEditing ? `Update ${itemLabel}` : `Publish ${itemLabel}`}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </SectionCard>
  );
}

/* -------------------------------------------------------------------------- */
/*                           ContentPreviewModal                              */
/* -------------------------------------------------------------------------- */

interface ContentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  activeSection: DashboardSection;
  activeSubTab: SubTab;
  title: string;
  videoUrl: string;
  coverPhoto: string;
  documentContent: string;
  otherPhotos: { id: string; photo: string; title: string; description: string }[];
  selectedOtherPhotos?: any[];
  pollQuestions: {
    id: string;
    imageUrl: string;
    question: string;
    selectedOptionIndex: number;
    options: { id: string; text: string }[];
  }[];
  quizQuestions: {
    id: string;
    imageUrl: string;
    question: string;
    options: string[];
    correctIndex: number;
  }[];
  productPrice: string;
  productOriginalPrice: string;
  productDiscount: string;
  productCurrency: string;
  productStockStatus: string;
  visibility: string;
  publicationStatus: string;
  publishDate: string;
  publishTime: string;
  pageLocation: string;
  eventLocation: string;
  tags: string[];
  customLabels: string[];
  collaboratorsCount: number;
}

export function ContentPreviewModal({
  open,
  onClose,
  activeSection,
  activeSubTab,
  title,
  videoUrl,
  coverPhoto,
  documentContent,
  otherPhotos,
  selectedOtherPhotos,
  pollQuestions,
  quizQuestions,
  productPrice,
  productOriginalPrice,
  productDiscount,
  productCurrency,
  productStockStatus,
  visibility,
  publicationStatus,
  publishDate,
  publishTime,
  pageLocation,
  eventLocation,
  tags,
  customLabels,
  collaboratorsCount
}: ContentPreviewModalProps) {
  if (!open) return null;

  const currencySymbol =
    productCurrency === 'USD'
      ? '$'
      : productCurrency === 'EUR'
      ? '€'
      : productCurrency === 'GBP'
      ? '£'
      : productCurrency === 'JPY'
      ? '¥'
      : productCurrency === 'SGD'
      ? 'S$'
      : '₱';

  const getTypeIcon = () => {
    if (activeSubTab === 'Videos') return <Video size={16} />;
    if (activeSubTab === 'Shorts') return <Film size={16} />;
    if (activeSubTab === 'Showbiz News') return <Newspaper size={16} />;
    if (activeSubTab === 'Photos') return <ImageIcon size={16} />;
    if (activeSubTab === 'Polls') return <BarChart3 size={16} />;
    if (activeSubTab === 'Quizzes') return <HelpCircle size={16} />;
    return <ShoppingBag size={16} />;
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-zinc-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Content Preview"
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              {getTypeIcon()}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                Content Preview · {activeSubTab === 'Quizzes' ? 'Quiz' : activeSubTab}
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {activeSection} · {publicationStatus} · {visibility}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Close preview"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Media Header */}
          {(activeSubTab === 'Videos' || activeSubTab === 'Shorts') && videoUrl && (
            <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 flex items-center gap-3.5">
              <div className="w-28 aspect-video rounded-xl overflow-hidden bg-zinc-950 shrink-0 flex items-center justify-center">
                {getVideoThumbnail(videoUrl, coverPhoto) ? (
                  <img
                    src={getVideoThumbnail(videoUrl, coverPhoto)!}
                    alt={title || 'Video preview'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Film size={22} className="text-zinc-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {getVideoDomain(videoUrl) || 'Video URL'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">{videoUrl}</p>
              </div>
            </div>
          )}

          {activeSubTab !== 'Videos' && activeSubTab !== 'Shorts' && coverPhoto && (
            <div
              className={`rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-700 ${
                activeSubTab === 'Products'
                  ? 'aspect-square max-w-[260px] bg-zinc-100 dark:bg-zinc-800'
                  : activeSubTab === 'Photos'
                  ? 'aspect-video w-full bg-zinc-950'
                  : 'aspect-video w-full bg-zinc-100 dark:bg-zinc-800'
              }`}
            >
              <img
                src={coverPhoto}
                alt={title || 'Cover preview'}
                className={`w-full h-full ${activeSubTab === 'Photos' ? 'object-contain' : 'object-cover'}`}
              />
            </div>
          )}

          {/* Title & Custom Labels */}
          <div className="space-y-2">
            {customLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {customLabels.map((lbl) => (
                  <span
                    key={lbl}
                    className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                  >
                    {lbl}
                  </span>
                ))}
              </div>
            )}
            <h2 className="text-lg sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {title.trim() || 'Untitled Entry'}
            </h2>
            {activeSubTab !== 'Photos' ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {publishDate || 'Today'}{publishTime ? ` at ${publishTime}` : ''}
                {pageLocation && pageLocation !== 'None / General' ? ` · Page: ${pageLocation}` : ''}
                {eventLocation && eventLocation !== 'None / General' ? ` · Event: ${eventLocation}` : ''}
                {collaboratorsCount > 0 ? ` · ${collaboratorsCount} collaborator(s)` : ''}
              </p>
            ) : (
              ((pageLocation && pageLocation !== 'None / General') ||
                (eventLocation && eventLocation !== 'None / General') ||
                collaboratorsCount > 0) && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {[
                    pageLocation && pageLocation !== 'None / General' ? `Page: ${pageLocation}` : '',
                    eventLocation && eventLocation !== 'None / General' ? `Event: ${eventLocation}` : '',
                    collaboratorsCount > 0 ? `${collaboratorsCount} collaborator(s)` : ''
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )
            )}
          </div>

          {/* Product Pricing Card Preview */}
          {activeSubTab === 'Products' && (
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Price
                </p>
                <div className="flex items-baseline gap-2.5 mt-0.5">
                  <span className="text-2xl font-black text-zinc-900 dark:text-zinc-50">
                    {currencySymbol}{productPrice || '0.00'}
                  </span>
                  {productOriginalPrice && (
                    <span className="text-sm text-zinc-400 line-through">
                      {currencySymbol}{productOriginalPrice}
                    </span>
                  )}
                  {productDiscount && (
                    <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                      {productDiscount}
                    </span>
                  )}
                </div>
              </div>
              <span className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                {productStockStatus}
              </span>
            </div>
          )}

          {/* Document Content */}
          {documentContent.trim() && (
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                Document Content
              </p>
              <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                {documentContent}
              </p>
            </div>
          )}

          {/* Photos Gallery Preview */}
          {activeSubTab === 'Photos' && otherPhotos.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Photo Gallery
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {otherPhotos.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-800/40 space-y-2.5"
                  >
                    {/* 1. Number Badge */}
                    <div className="flex items-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-zinc-200/75 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-bold text-zinc-700 dark:text-zinc-200 tabular-nums">
                        {idx + 1} of {otherPhotos.length}
                      </span>
                    </div>

                    {/* 2. Photo (Strict 16:9 Aspect Ratio) */}
                    <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-zinc-950 border border-zinc-200/80 dark:border-zinc-700">
                      {p.photo ? (
                        <img
                          src={p.photo}
                          alt={p.title || `Photo ${idx + 1} of ${otherPhotos.length}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain mx-auto block"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">No image</div>
                      )}
                    </div>

                    {/* 3. Title */}
                    {p.title && (
                      <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 break-words">
                        {p.title}
                      </p>
                    )}

                    {/* 4. Description */}
                    {p.description && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap leading-relaxed break-words">
                        {p.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Polls Preview */}
          {activeSubTab === 'Polls' && pollQuestions.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Polls ({pollQuestions.length})
              </p>
              {pollQuestions.map((pq, idx) => (
                <div key={pq.id} className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-800/40 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-zinc-900 dark:bg-indigo-600 text-white">
                      {idx + 1} of {pollQuestions.length}
                    </span>
                  </div>
                  {pq.imageUrl && (
                    <div className="aspect-video rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700">
                      <img src={pq.imageUrl} alt={`Poll ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {pq.question || `Poll Question ${idx + 1}`}
                  </p>
                  <div className="space-y-1.5">
                    {pq.options.map((opt, oIdx) => (
                      <div
                        key={opt.id || oIdx}
                        className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-2"
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                            pq.selectedOptionIndex === oIdx
                              ? 'border-indigo-600 bg-indigo-600'
                              : 'border-zinc-400'
                          }`}
                        />
                        <span>{opt.text || `Option ${oIdx + 1}`}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quiz Preview */}
          {activeSubTab === 'Quizzes' && quizQuestions.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Quiz Questions ({quizQuestions.length})
              </p>
              {quizQuestions.map((qq, idx) => (
                <div key={qq.id} className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-800/40 space-y-2.5">
                  <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-zinc-900 dark:bg-indigo-600 text-white">
                    {idx + 1} of {quizQuestions.length}
                  </span>
                  {qq.imageUrl && (
                    <div className="aspect-video rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700">
                      <img src={qq.imageUrl} alt={`Question ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {qq.question || `Question ${idx + 1}`}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {qq.options.map((opt, oIdx) => (
                      <div
                        key={oIdx}
                        className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                          qq.correctIndex === oIdx
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                            : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        <span>Answer {oIdx + 1}:</span>
                        <span className="truncate">{opt || '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              {tags.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            Back to Editor
          </button>
        </div>
      </div>
    </div>
  );
}
