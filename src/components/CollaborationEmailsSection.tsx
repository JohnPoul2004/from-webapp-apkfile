import React, { useState, useEffect } from 'react';
import {
  Mail,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Star,
  Pencil,
  Send,
  X,
  Check,
  Bell,
  Loader2,
  AlertTriangle
} from 'lucide-react';

export interface CollaborationEmailItem {
  id: string;
  email: string;
  status: 'Active' | 'Pending' | 'Verified' | 'Disabled';
  isPrimary: boolean;
  addedAt: string;
  verifiedAt?: string;
  notificationsEnabled: boolean;
}

interface CollaborationEmailsSectionProps {
  currentUser: any;
  setActionNotice: (msg: string) => void;
}

export const CollaborationEmailsSection: React.FC<CollaborationEmailsSectionProps> = ({
  currentUser,
  setActionNotice
}) => {
  const [emails, setEmails] = useState<CollaborationEmailItem[]>(() => {
    try {
      const uid = currentUser?.uid || 'guest';
      const stored = localStorage.getItem(`dmm_collab_emails_${uid}`);
      if (stored) return JSON.parse(stored);
    } catch (_) {}
    return [
      {
        id: '1',
        email: currentUser?.email || 'primary.user@example.com',
        status: 'Verified',
        isPrimary: true,
        addedAt: new Date(Date.now() - 86400000 * 30).toISOString(),
        verifiedAt: new Date(Date.now() - 86400000 * 29).toISOString(),
        notificationsEnabled: true
      },
      {
        id: '2',
        email: 'collaborator.team@example.com',
        status: 'Active',
        isPrimary: false,
        addedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        notificationsEnabled: true
      }
    ];
  });

  const [newEmailInput, setNewEmailInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEmailInput, setEditingEmailInput] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  useEffect(() => {
    try {
      const uid = currentUser?.uid || 'guest';
      localStorage.setItem(`dmm_collab_emails_${uid}`, JSON.stringify(emails));
    } catch (_) {}
  }, [emails, currentUser]);

  const handleAddEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newEmailInput.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setActionNotice('Please enter a valid collaboration email address.');
      return;
    }
    if (emails.some((item) => item.email.toLowerCase() === trimmed)) {
      setActionNotice('This email address is already added to your collaboration list.');
      return;
    }

    setLoadingAction('add');
    setTimeout(() => {
      const newItem: CollaborationEmailItem = {
        id: Date.now().toString(),
        email: trimmed,
        status: 'Pending',
        isPrimary: emails.length === 0,
        addedAt: new Date().toISOString(),
        notificationsEnabled: true
      };
      setEmails((prev) => [...prev, newItem]);
      setNewEmailInput('');
      setLoadingAction(null);
      setActionNotice(`Collaboration email ${trimmed} added successfully. Verification link sent.`);
    }, 400);
  };

  const handleSetPrimary = (id: string) => {
    setEmails((prev) =>
      prev.map((item) => ({
        ...item,
        isPrimary: item.id === id
      }))
    );
    const target = emails.find((e) => e.id === id);
    if (target) {
      setActionNotice(`${target.email} set as primary collaboration email.`);
    }
  };

  const handleVerify = (id: string) => {
    setLoadingAction(`verify_${id}`);
    setTimeout(() => {
      setEmails((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: 'Verified', verifiedAt: new Date().toISOString() }
            : item
        )
      );
      setLoadingAction(null);
      setActionNotice('Collaboration email verified successfully.');
    }, 400);
  };

  const handleToggleNotifications = (id: string) => {
    setEmails((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, notificationsEnabled: !item.notificationsEnabled } : item
      )
    );
    setActionNotice('Notification preferences updated for collaboration email.');
  };

  const handleStartEdit = (item: CollaborationEmailItem) => {
    setEditingId(item.id);
    setEditingEmailInput(item.email);
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editingEmailInput.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setActionNotice('Please enter a valid email address.');
      return;
    }
    setEmails((prev) =>
      prev.map((item) => (item.id === id ? { ...item, email: trimmed } : item))
    );
    setEditingId(null);
    setEditingEmailInput('');
    setActionNotice('Collaboration email updated.');
  };

  const handleDeleteEmail = (id: string) => {
    const target = emails.find((e) => e.id === id);
    if (target?.isPrimary) {
      setActionNotice('Cannot delete the primary collaboration email. Set another email as primary first.');
      setDeleteConfirmId(null);
      return;
    }
    setEmails((prev) => prev.filter((item) => item.id !== id));
    setDeleteConfirmId(null);
    setActionNotice('Collaboration email removed.');
  };

  return (
    <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
            <Mail size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Collaboration Emails
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Manage secondary and collaboration email addresses for team invites, shared projects, and notifications
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] dark:text-[#60A5FA] rounded-full text-xs font-bold border border-blue-200/60 dark:border-blue-900/40">
            {emails.length} Registered
          </span>
        </div>
      </div>

      {/* Add New Collaboration Email Form */}
      <form onSubmit={handleAddEmail} className="space-y-3">
        <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0]">
          Add New Collaboration Email
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
            <input
              type="email"
              value={newEmailInput}
              onChange={(e) => setNewEmailInput(e.target.value)}
              placeholder="colleague@example.com"
              className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] transition-all font-medium"
            />
          </div>
          <button
            type="submit"
            disabled={loadingAction === 'add' || !newEmailInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-all shrink-0 min-h-[38px]"
          >
            {loadingAction === 'add' ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <Plus size={14} />
                <span>Add Email</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Emails List */}
      <div className="space-y-3 pt-2">
        {emails.length === 0 ? (
          <div className="text-center py-10 bg-slate-50/60 dark:bg-[#1E293B]/30 rounded-2xl border border-dashed border-slate-200 dark:border-[#334155] space-y-2">
            <Mail size={32} className="mx-auto text-[#94A3B8]" />
            <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">No collaboration emails added</p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Add an email address above to begin collaborating.</p>
          </div>
        ) : (
          emails.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition-all ${
                item.isPrimary
                  ? 'bg-blue-50/40 dark:bg-blue-950/15 border-blue-200 dark:border-blue-900/40'
                  : 'bg-white dark:bg-[#1E293B]/40 border-slate-200 dark:border-[#334155]'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    item.isPrimary
                      ? 'bg-[#2563EB] text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-zinc-800 text-[#64748B] dark:text-[#94A3B8]'
                  }`}>
                    <Mail size={16} />
                  </div>

                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {editingId === item.id ? (
                        <div className="flex items-center gap-2 w-full max-w-xs">
                          <input
                            type="email"
                            value={editingEmailInput}
                            onChange={(e) => setEditingEmailInput(e.target.value)}
                            className="w-full px-2.5 py-1 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(item.id)}
                            className="px-2.5 py-1 bg-[#2563EB] text-white rounded-lg text-xs font-bold cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2.5 py-1 bg-slate-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 rounded-lg text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {item.email}
                        </span>
                      )}

                      {item.isPrimary && (
                        <span className="px-2 py-0.5 bg-[#2563EB] text-white text-[10px] font-extrabold rounded-full flex items-center gap-1 shadow-2xs">
                          <Star size={10} className="fill-white" />
                          <span>Primary</span>
                        </span>
                      )}

                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                          item.status === 'Verified'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : item.status === 'Active'
                            ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      Added {new Date(item.addedAt).toLocaleDateString()}
                      {item.verifiedAt && ` • Verified ${new Date(item.verifiedAt).toLocaleDateString()}`}
                    </p>
                  </div>
                </div>

                {/* Actions & Toggles */}
                <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-[#334155]">
                  {/* Notification Toggle */}
                  <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0F172A] text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
                    <Bell size={13} className={item.notificationsEnabled ? 'text-[#2563EB]' : 'text-[#94A3B8]'} />
                    <span>Alerts</span>
                    <input
                      type="checkbox"
                      checked={item.notificationsEnabled}
                      onChange={() => handleToggleNotifications(item.id)}
                      className="rounded accent-[#2563EB] cursor-pointer ml-1"
                    />
                  </label>

                  {item.status !== 'Verified' && (
                    <button
                      type="button"
                      disabled={loadingAction === `verify_${item.id}`}
                      onClick={() => handleVerify(item.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold cursor-pointer transition-colors shadow-2xs flex items-center gap-1"
                    >
                      {loadingAction === `verify_${item.id}` ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={13} />
                      )}
                      <span>Verify</span>
                    </button>
                  )}

                  {!item.isPrimary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(item.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-[#334155] dark:text-[#E2E8F0] text-[11px] font-bold cursor-pointer transition-colors shadow-2xs flex items-center gap-1"
                    >
                      <Star size={13} />
                      <span>Make Primary</span>
                    </button>
                  )}

                  {editingId !== item.id && (
                    <button
                      type="button"
                      onClick={() => handleStartEdit(item)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                      title="Edit email"
                    >
                      <Pencil size={14} />
                    </button>
                  )}

                  {!item.isPrimary && (
                    <>
                      {deleteConfirmId === item.id ? (
                        <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/40 p-1 rounded-lg border border-rose-200 dark:border-rose-900/50">
                          <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 px-1">Delete?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteEmail(item.id)}
                            className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="px-2 py-0.5 bg-slate-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 rounded text-[10px] font-bold cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(item.id)}
                          className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                          title="Delete email"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
