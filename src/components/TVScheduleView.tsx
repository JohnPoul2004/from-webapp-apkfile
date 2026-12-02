import React, { useState, useEffect, useMemo } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import {
  Tv,
  Calendar,
  Clock,
  Search,
  Radio,
  Bell,
  BellRing,
  Check,
  X,
  Plus,
  Pencil,
  Trash2,
  Users,
  Shield,
  CalendarDays,
  ListFilter,
  AlertCircle,
  Lock,
  Upload,
  CheckCircle2
} from 'lucide-react';
import { db } from '../firebase';
import { UserProfile } from '../types';
import { logActivity } from '../utils/activityLogger';
import {
  DEFAULT_TV_PROGRAMS,
  DAYS_OF_WEEK,
  DayType,
  TVProgram,
  TVProgramCategory,
  ParentalRating,
  CastMember,
  getDefaultChannelForCategory,
  getProgramArtworkDataUri,
  getProgramStartEnd,
  formatMinutesTo12h,
  formatTimeInputFromLabel,
  formatTimeLabelFrom24h
} from '../data/defaultTVSchedule';

interface TVScheduleViewProps {
  currentUser?: FirebaseUser | null;
  currentUserProfile?: UserProfile | null;
  onActionNotice?: (msg: string) => void;
}

interface ComputedProgram extends TVProgram {
  startMinutes: number;
  endMinutes: number;
  startLabel: string;
  endLabel: string;
  status: 'LIVE' | 'NEXT' | 'FINISHED' | 'SCHEDULED';
  progressPercent: number;
  remainingLabel: string;
}

interface ReminderItem {
  id: string;
  programId: string;
  programTitle: string;
  programTime: string;
  day: DayType;
  startMinutes: number;
  notifyAtMs: number;
  triggered?: boolean;
}

const CATEGORIES: ('All' | TVProgramCategory)[] = [
  'All',
  'News',
  'Drama',
  'Entertainment',
  'Comedy',
  'Public Affairs',
  'Lifestyle',
  'Movie',
  'Shopping'
];

const CATEGORY_OPTIONS: TVProgramCategory[] = [
  'News',
  'Drama',
  'Entertainment',
  'Comedy',
  'Public Affairs',
  'Lifestyle',
  'Movie',
  'Shopping'
];

const DEFAULT_ID_SET = new Set(DEFAULT_TV_PROGRAMS.map((p) => p.id));

function computeProgramTiming(
  prog: TVProgram,
  nextStartMinutes: number | null,
  activeDay: DayType,
  realCurrentDay: DayType,
  now: Date
): Omit<ComputedProgram, keyof TVProgram> {
  const parsed = getProgramStartEnd(prog);
  const startMinutes = parsed.startMinutes;
  let endMinutes = parsed.endMinutes;

  const hasExplicitRange = Boolean((prog.startTime && prog.endTime) || prog.time.includes('-'));
  if (!hasExplicitRange && nextStartMinutes !== null && nextStartMinutes > startMinutes && nextStartMinutes - startMinutes <= 180) {
    endMinutes = nextStartMinutes;
  }

  const startLabel = formatMinutesTo12h(startMinutes);
  const endLabel = formatMinutesTo12h(endMinutes);

  if (activeDay !== realCurrentDay) {
    return {
      startMinutes,
      endMinutes,
      startLabel,
      endLabel,
      status: 'SCHEDULED',
      progressPercent: 0,
      remainingLabel: `Airs ${activeDay}`
    };
  }

  const nowMins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;

  if (nowMins >= startMinutes && nowMins < endMinutes) {
    const duration = Math.max(1, endMinutes - startMinutes);
    const elapsed = nowMins - startMinutes;
    const progressPercent = Math.min(100, Math.max(0, (elapsed / duration) * 100));
    const remainingMins = Math.max(1, Math.ceil(endMinutes - nowMins));
    const hrs = Math.floor(remainingMins / 60);
    const mins = remainingMins % 60;
    const remainingText = hrs > 0 ? `${hrs}h ${mins}m left` : `${mins}m left`;

    return {
      startMinutes,
      endMinutes,
      startLabel,
      endLabel,
      status: 'LIVE',
      progressPercent,
      remainingLabel: remainingText
    };
  }

  if (nowMins < startMinutes) {
    const minsUntil = Math.ceil(startMinutes - nowMins);
    const hrs = Math.floor(minsUntil / 60);
    const mins = minsUntil % 60;
    const startsIn = hrs > 0 ? `Starts in ${hrs}h ${mins}m` : `Starts in ${mins}m`;
    return {
      startMinutes,
      endMinutes,
      startLabel,
      endLabel,
      status: 'NEXT',
      progressPercent: 0,
      remainingLabel: startsIn
    };
  }

  return {
    startMinutes,
    endMinutes,
    startLabel,
    endLabel,
    status: 'FINISHED',
    progressPercent: 100,
    remainingLabel: 'Aired earlier'
  };
}

export const TVScheduleView: React.FC<TVScheduleViewProps> = ({
  currentUser,
  currentUserProfile,
  onActionNotice
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [firestorePrograms, setFirestorePrograms] = useState<Record<string, TVProgram>>({});
  const [scheduleLoading, setScheduleLoading] = useState<boolean>(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const daysByJsIndex: DayType[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
  ];
  const realCurrentDay = daysByJsIndex[now.getDay()];

  const [activeDay, setActiveDay] = useState<DayType>(() => daysByJsIndex[new Date().getDay()]);
  const [viewMode, setViewMode] = useState<'today' | 'full'>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | TVProgramCategory>('All');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Admin & Authentication Permission Check
  const isAuthenticated = Boolean(currentUser?.uid && !currentUser.isAnonymous);
  const canManageSchedule = useMemo(() => {
    if (!isAuthenticated) return false;
    if (currentUserProfile?.role === 'viewer') return false;
    if (
      currentUserProfile?.role === 'admin' ||
      currentUserProfile?.isAdmin === true ||
      currentUser?.email?.toLowerCase() === 'johnpoulbsabocojan@gmail.com'
    ) {
      return true;
    }
    // Authenticated workspace owner has schedule administration access on their workspace
    return true;
  }, [isAuthenticated, currentUser, currentUserProfile]);

  const showNotice = (msg: string) => {
    setToastMessage(msg);
    if (onActionNotice) onActionNotice(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  // Live clock tick every second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Firestore real-time subscription for TV Schedule programs
  useEffect(() => {
    if (!currentUser?.uid) {
      setFirestorePrograms({});
      setScheduleLoading(false);
      setScheduleError(null);
      return;
    }

    setScheduleLoading(true);
    setScheduleError(null);

    const colRef = collection(db, 'users', currentUser.uid, 'tv_schedule');
    const unsubscribe = onSnapshot(
      colRef,
      (snap) => {
        const docsMap: Record<string, TVProgram> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          docsMap[docSnap.id] = {
            id: docSnap.id,
            title: d.title || 'Untitled Program',
            time: d.time || '08:00 AM - 09:00 AM',
            startTime: d.startTime,
            endTime: d.endTime,
            week: d.week || (Array.isArray(d.days) ? d.days.join(', ') : 'Daily'),
            hostOrStar: d.hostOrStar || 'DMM Network Cast',
            description: d.description || '',
            coverPhoto:
              d.coverPhoto ||
              getProgramArtworkDataUri(d.title || 'Program', (d.category as TVProgramCategory) || 'Entertainment'),
            category: (d.category as TVProgramCategory) || 'Entertainment',
            channel: d.channel || getDefaultChannelForCategory((d.category as TVProgramCategory) || 'Entertainment'),
            days: Array.isArray(d.days) && d.days.length > 0 ? d.days : ['Monday'],
            rating: (d.rating as ParentalRating) || 'PG',
            cast: Array.isArray(d.cast) ? d.cast : undefined,
            supportingCast: Array.isArray(d.supportingCast) ? d.supportingCast : undefined,
            recurringCast: Array.isArray(d.recurringCast) ? d.recurringCast : undefined,
            guestCast: Array.isArray(d.guestCast) ? d.guestCast : undefined,
            isCustom: Boolean(d.isCustom),
            isDeleted: Boolean(d.isDeleted),
            ownerUid: d.ownerUid
          };
        });
        setFirestorePrograms(docsMap);
        setScheduleLoading(false);
      },
      (err) => {
        console.warn('Firestore tv_schedule listener error:', err);
        setScheduleError('Unable to sync custom schedules from Firestore.');
        setScheduleLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Merge Default Programs + Firestore Overrides / Custom Programs
  const mergedPrograms = useMemo<TVProgram[]>(() => {
    const result: TVProgram[] = [];
    const handledIds = new Set<string>();

    DEFAULT_TV_PROGRAMS.forEach((def) => {
      handledIds.add(def.id);
      const override = firestorePrograms[def.id];
      if (override) {
        if (!override.isDeleted) {
          result.push({
            ...def,
            ...override,
            cast: override.cast ?? def.cast,
            supportingCast: override.supportingCast ?? def.supportingCast,
            recurringCast: override.recurringCast ?? def.recurringCast,
            guestCast: override.guestCast ?? def.guestCast
          });
        }
      } else {
        result.push(def);
      }
    });

    Object.values(firestorePrograms).forEach((fsProg) => {
      if (!handledIds.has(fsProg.id) && !fsProg.isDeleted) {
        result.push(fsProg);
      }
    });

    return result;
  }, [firestorePrograms]);

  // Build chronological schedule for a specific day
  const buildChronologicalDay = (day: DayType): ComputedProgram[] => {
    const raw = mergedPrograms
      .filter((p) => p.days.includes(day))
      .map((prog) => ({
        prog,
        ...getProgramStartEnd(prog)
      }))
      .sort((a, b) => a.startMinutes - b.startMinutes);

    return raw.map((item, idx) => {
      const next = raw[idx + 1];
      const timing = computeProgramTiming(
        item.prog,
        next ? next.startMinutes : null,
        day,
        realCurrentDay,
        now
      );
      return {
        ...item.prog,
        ...timing
      };
    });
  };

  const chronologicalActiveDay = useMemo(
    () => buildChronologicalDay(activeDay),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mergedPrograms, activeDay, realCurrentDay, now]
  );

  const chronologicalToday = useMemo(
    () => buildChronologicalDay(realCurrentDay),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mergedPrograms, realCurrentDay, now]
  );

  // Live program & Up Next for Today Spotlight
  const liveNowProgram = useMemo(
    () => chronologicalToday.find((p) => p.status === 'LIVE') || null,
    [chronologicalToday]
  );

  const nextUpProgram = useMemo(() => {
    const firstNext = chronologicalToday.find((p) => p.status === 'NEXT');
    if (firstNext) return firstNext;
    return chronologicalToday[0] || null;
  }, [chronologicalToday]);

  // Filter active day list
  const filteredDayPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chronologicalActiveDay.filter((prog) => {
      if (selectedCategory !== 'All' && prog.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = [
        prog.title,
        prog.hostOrStar,
        prog.description,
        prog.category,
        prog.channel,
        prog.time
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [chronologicalActiveDay, searchQuery, selectedCategory]);

  // Reminders state
  const [reminders, setReminders] = useState<Record<string, ReminderItem>>(() => {
    try {
      const saved = localStorage.getItem('tv_schedule_reminders');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleReminder = async (prog: ComputedProgram, day: DayType) => {
    const key = `${prog.id}_${day}`;
    if (reminders[key]) {
      const updated = { ...reminders };
      delete updated[key];
      setReminders(updated);
      try {
        localStorage.setItem('tv_schedule_reminders', JSON.stringify(updated));
      } catch {
        // ignore
      }
      showNotice(`Reminder removed for "${prog.title}".`);
      return;
    }

    const currentDate = new Date();
    const targetIdx = daysByJsIndex.indexOf(day);
    const offset = (targetIdx - currentDate.getDay() + 7) % 7;
    const targetDate = new Date(currentDate);
    targetDate.setDate(currentDate.getDate() + offset);
    targetDate.setHours(Math.floor(prog.startMinutes / 60), prog.startMinutes % 60, 0, 0);

    let notifyAtMs = targetDate.getTime() - 5 * 60 * 1000;
    if (notifyAtMs <= Date.now()) {
      targetDate.setDate(targetDate.getDate() + 7);
      notifyAtMs = targetDate.getTime() - 5 * 60 * 1000;
    }

    const updated = {
      ...reminders,
      [key]: {
        id: key,
        programId: prog.id,
        programTitle: prog.title,
        programTime: `${prog.startLabel} - ${prog.endLabel}`,
        day,
        startMinutes: prog.startMinutes,
        notifyAtMs,
        triggered: false
      }
    };
    setReminders(updated);
    try {
      localStorage.setItem('tv_schedule_reminders', JSON.stringify(updated));
    } catch {
      // ignore
    }
    showNotice(`Reminder set for "${prog.title}" on ${day} (${prog.startLabel}).`);
  };

  // Add / Edit Schedule Modal State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formStartTime, setFormStartTime] = useState('08:00');
  const [formEndTime, setFormEndTime] = useState('09:00');
  const [formCategory, setFormCategory] = useState<TVProgramCategory>('News');
  const [formChannel, setFormChannel] = useState('DMM News Channel');
  const [formHostOrStar, setFormHostOrStar] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCoverPhoto, setFormCoverPhoto] = useState('');
  const [formRating, setFormRating] = useState<ParentalRating>('PG');
  const [formDays, setFormDays] = useState<DayType[]>(['Monday']);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirmation Modal State
  const [programToDelete, setProgramToDelete] = useState<ComputedProgram | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Cast Modal State
  const [selectedDramaForCast, setSelectedDramaForCast] = useState<TVProgram | null>(null);

  const openAddModal = () => {
    if (!canManageSchedule) {
      showNotice('Administrator permissions and authentication are required to add programs.');
      return;
    }
    setEditingProgramId(null);
    setFormTitle('');
    setFormStartTime('08:00');
    setFormEndTime('09:00');
    setFormCategory('News');
    setFormChannel(getDefaultChannelForCategory('News'));
    setFormHostOrStar('');
    setFormDescription('');
    setFormCoverPhoto('');
    setFormRating('PG');
    setFormDays([activeDay]);
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const openEditModal = (prog: ComputedProgram) => {
    if (!canManageSchedule) {
      showNotice('Administrator permissions and authentication are required to edit programs.');
      return;
    }
    setEditingProgramId(prog.id);
    setFormTitle(prog.title);
    setFormStartTime(prog.startTime ? formatTimeInputFromLabel(prog.startTime) : formatTimeInputFromLabel(prog.startLabel));
    setFormEndTime(prog.endTime ? formatTimeInputFromLabel(prog.endTime) : formatTimeInputFromLabel(prog.endLabel));
    setFormCategory(prog.category);
    setFormChannel(prog.channel || getDefaultChannelForCategory(prog.category));
    setFormHostOrStar(prog.hostOrStar);
    setFormDescription(prog.description);
    setFormCoverPhoto(prog.coverPhoto.startsWith('data:image/svg+xml') ? '' : prog.coverPhoto);
    setFormRating(prog.rating || 'PG');
    setFormDays(prog.days);
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleToggleFormDay = (day: DayType) => {
    setFormDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day]
    );
  };

  const handleUploadThumbnail = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFormError('Thumbnail image must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormCoverPhoto(reader.result);
        setFormError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser?.uid || !canManageSchedule) {
      setFormError('Authentication and administrator access required.');
      return;
    }

    const cleanTitle = formTitle.trim();
    if (!cleanTitle) {
      setFormError('Program title is required.');
      return;
    }
    if (formDays.length === 0) {
      setFormError('Select at least one broadcast day.');
      return;
    }

    const startFormatted = formatTimeLabelFrom24h(formStartTime);
    const endFormatted = formatTimeLabelFrom24h(formEndTime);
    const combinedTime = `${startFormatted} - ${endFormatted}`;
    const weekSummary =
      formDays.length === 7
        ? 'Monday - Sunday'
        : formDays.length === 5 &&
          ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].every((d) =>
            formDays.includes(d as DayType)
          )
        ? 'Monday - Friday'
        : formDays.join(', ');

    const targetId = editingProgramId || `tv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const resolvedCover =
      formCoverPhoto.trim() || getProgramArtworkDataUri(cleanTitle, formCategory);

    setFormSaving(true);
    setFormError(null);

    try {
      const payload = {
        id: targetId,
        title: cleanTitle,
        time: combinedTime,
        startTime: startFormatted,
        endTime: endFormatted,
        week: weekSummary,
        days: formDays,
        category: formCategory,
        channel: formChannel.trim() || getDefaultChannelForCategory(formCategory),
        hostOrStar: formHostOrStar.trim() || 'DMM Network Hosts',
        description: formDescription.trim() || 'Broadcast programming on DMM Network Philippines.',
        coverPhoto: resolvedCover,
        rating: formRating,
        isCustom: !DEFAULT_ID_SET.has(targetId),
        isDeleted: false,
        ownerUid: currentUser.uid,
        updatedBy: currentUser.email || currentUser.uid,
        updatedAt: serverTimestamp(),
        ...(editingProgramId ? {} : { createdAt: serverTimestamp() })
      };

      await setDoc(doc(db, 'users', currentUser.uid, 'tv_schedule', targetId), payload, {
        merge: true
      });

      logActivity({
        action: editingProgramId ? 'UPDATE' : 'CREATE',
        category: editingProgramId ? 'Content Edited' : 'Content Created',
        title: `${editingProgramId ? 'Updated' : 'Added'} TV Schedule: "${cleanTitle}"`,
        details: `${combinedTime} · ${payload.channel} · Days: ${weekSummary}`,
        section: 'TV Schedule',
        userId: currentUser.uid,
        userName: currentUserProfile?.fullName || currentUser.displayName || undefined,
        userEmail: currentUser.email || undefined,
        userPhotoURL: currentUserProfile?.photoURL || currentUser.photoURL || undefined,
        status: 'success'
      }).catch(() => {});

      setIsFormModalOpen(false);
      showNotice(`Program "${cleanTitle}" ${editingProgramId ? 'updated' : 'added'} in Firestore.`);
    } catch (err: any) {
      console.error('Failed to save TV program:', err);
      setFormError(err?.message || 'Unable to save program to Firestore.');
    } finally {
      setFormSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!programToDelete || !currentUser?.uid || !canManageSchedule) return;
    setDeleting(true);

    try {
      const docRef = doc(db, 'users', currentUser.uid, 'tv_schedule', programToDelete.id);
      if (DEFAULT_ID_SET.has(programToDelete.id)) {
        await setDoc(
          docRef,
          {
            id: programToDelete.id,
            title: programToDelete.title,
            isDeleted: true,
            updatedBy: currentUser.email || currentUser.uid,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
      } else {
        await deleteDoc(docRef);
      }

      logActivity({
        action: 'DELETE',
        category: 'Content Deleted',
        title: `Removed TV Schedule: "${programToDelete.title}"`,
        details: `Removed slot ${programToDelete.startLabel} - ${programToDelete.endLabel}`,
        section: 'TV Schedule',
        userId: currentUser.uid,
        userName: currentUserProfile?.fullName || currentUser.displayName || undefined,
        userEmail: currentUser.email || undefined,
        userPhotoURL: currentUserProfile?.photoURL || currentUser.photoURL || undefined,
        status: 'warning'
      }).catch(() => {});

      showNotice(`Removed "${programToDelete.title}" from TV Schedule.`);
      setProgramToDelete(null);
    } catch (err: any) {
      console.error('Failed to delete TV program:', err);
      showNotice(err?.message || 'Unable to remove program right now.');
    } finally {
      setDeleting(false);
    }
  };

  const formattedDateDay = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const formattedClock = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  const castCountFor = (p: TVProgram) =>
    (p.cast?.length || 0) +
    (p.supportingCast?.length || 0) +
    (p.recurringCast?.length || 0) +
    (p.guestCast?.length || 0);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 font-['Montserrat',sans-serif] text-slate-900 dark:text-slate-50 relative">
      {/* Action Toast Notice */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 shadow-xl flex items-center gap-2.5 text-xs font-medium">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Header Card with Date, Day, Time & Live Now Indicator */}
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Tv size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  TV Schedule
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-bold uppercase tracking-wider">
                  <Radio size={12} />
                  <span>Live Now</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {formattedDateDay}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live Digital Clock */}
            <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-[#1E293B] flex items-center gap-2">
              <Clock size={15} className="text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                {formattedClock}
              </span>
            </div>

            {/* Full Schedule Toggle */}
            <button
              type="button"
              onClick={() => setViewMode((prev) => (prev === 'today' ? 'full' : 'today'))}
              className={`h-9 px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'full'
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-[#1E293B] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <CalendarDays size={15} />
              <span>{viewMode === 'full' ? 'Day View' : 'View Full TV Schedule'}</span>
            </button>

            {/* Icon-Only Add Program Button (Admin Protected) */}
            <button
              type="button"
              onClick={openAddModal}
              disabled={!canManageSchedule}
              title={
                canManageSchedule
                  ? 'Add TV program schedule'
                  : 'Sign in with administrator permissions to add schedules'
              }
              aria-label="Add TV program schedule"
              className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {!isAuthenticated && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-[#1E293B] flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Lock size={14} className="text-slate-400 shrink-0" />
            <span>Sign in with an administrator account to add, edit, or delete TV schedules.</span>
          </div>
        )}

        {scheduleError && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle size={14} className="shrink-0" />
            <span>{scheduleError}</span>
          </div>
        )}
      </div>

      {/* Live Now & Next Up Cards (Desktop & Tablet 2-Column, Mobile Stack) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* LIVE NOW Card with Remaining Time Progress Bar */}
        <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-rose-200 dark:border-rose-900/60 p-5 shadow-xs flex flex-col justify-between space-y-4">
          {liveNowProgram ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-bold uppercase tracking-wider">
                    <Radio size={12} />
                    <span>LIVE</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {liveNowProgram.channel || liveNowProgram.category}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {liveNowProgram.startLabel} – {liveNowProgram.endLabel}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <img
                  src={liveNowProgram.coverPhoto}
                  alt={liveNowProgram.title}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = getProgramArtworkDataUri(
                      liveNowProgram.title,
                      liveNowProgram.category
                    );
                  }}
                  className="w-24 h-16 rounded-xl object-cover border border-slate-200 dark:border-[#1E293B] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                    {liveNowProgram.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {liveNowProgram.hostOrStar}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1 mt-1">
                    {liveNowProgram.description}
                  </p>
                </div>
              </div>

              {/* Remaining Time Progress Bar */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    Broadcast Progress ({Math.round(liveNowProgram.progressPercent)}%)
                  </span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    {liveNowProgram.remainingLabel}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-rose-600 transition-all duration-500"
                    style={{ width: `${liveNowProgram.progressPercent}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="py-6 text-center space-y-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold uppercase">
                Off-Air Window
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white pt-1">
                No program currently airing for {realCurrentDay}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check upcoming programs in the schedule below.
              </p>
            </div>
          )}
        </div>

        {/* NEXT Program Card */}
        <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 shadow-xs flex flex-col justify-between space-y-4">
          {nextUpProgram ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 text-[11px] font-bold uppercase tracking-wider">
                    <Clock size={12} />
                    <span>NEXT</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {nextUpProgram.channel || nextUpProgram.category}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {nextUpProgram.startLabel} – {nextUpProgram.endLabel}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <img
                  src={nextUpProgram.coverPhoto}
                  alt={nextUpProgram.title}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = getProgramArtworkDataUri(
                      nextUpProgram.title,
                      nextUpProgram.category
                    );
                  }}
                  className="w-24 h-16 rounded-xl object-cover border border-slate-200 dark:border-[#1E293B] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                    {nextUpProgram.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {nextUpProgram.hostOrStar}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1 mt-1">
                    {nextUpProgram.description}
                  </p>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs border-t border-slate-100 dark:border-[#1E293B]">
                <span className="font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                  {nextUpProgram.remainingLabel}
                </span>
                <button
                  type="button"
                  onClick={() => toggleReminder(nextUpProgram, realCurrentDay)}
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {reminders[`${nextUpProgram.id}_${realCurrentDay}`] ? (
                    <>
                      <BellRing size={13} />
                      <span>Reminder Active</span>
                    </>
                  ) : (
                    <>
                      <Bell size={13} />
                      <span>Remind Me</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No upcoming slots scheduled today.
            </div>
          )}
        </div>
      </div>

      {/* FULL WEEKLY SCHEDULE VIEW OR DAY LINEUP VIEW */}
      {viewMode === 'full' ? (
        <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#1E293B]">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Full Weekly TV Schedule
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete chronological programming across Monday through Sunday.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('today')}
              className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E293B] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Switch to {activeDay} Lineup
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {DAYS_OF_WEEK.map((day) => {
              const items = buildChronologicalDay(day);
              const isTodayCol = day === realCurrentDay;
              return (
                <div
                  key={day}
                  className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50/60 dark:bg-slate-900/40 overflow-hidden flex flex-col"
                >
                  <div className="px-4 py-3 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-blue-600 dark:text-blue-400" />
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{day}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {isTodayCol && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                          Today
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                        {items.length} shows
                      </span>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-200/70 dark:divide-[#1E293B] max-h-96 overflow-y-auto">
                    {items.map((prog) => (
                      <div
                        key={`${day}-${prog.id}`}
                        className="p-3 hover:bg-white dark:hover:bg-[#0F172A] transition-colors flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                            <span>
                              {prog.startLabel} – {prog.endLabel}
                            </span>
                            {prog.status === 'LIVE' && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white text-[10px] font-bold">
                                LIVE
                              </span>
                            )}
                            {prog.status === 'NEXT' && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                                NEXT
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate mt-0.5">
                            {prog.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {prog.category} · {prog.channel}
                          </div>
                        </div>

                        {canManageSchedule && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(prog)}
                              aria-label={`Edit ${prog.title}`}
                              title="Edit program"
                              className="w-7 h-7 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center cursor-pointer"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setProgramToDelete(prog)}
                              aria-label={`Delete ${prog.title}`}
                              title="Delete program"
                              className="w-7 h-7 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* Day Selector + Search + Category Filter Bar */}
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-4 sm:p-5 shadow-xs space-y-4">
            {/* Day Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {DAYS_OF_WEEK.map((day) => {
                const isSelected = activeDay === day;
                const isTodayTab = realCurrentDay === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setActiveDay(day)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{day}</span>
                    {isTodayTab && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        Today
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Search & Category Select */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
              <div className="relative md:col-span-2">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${activeDay} programs by title, host, category, or channel...`}
                  className="w-full h-10 pl-9 pr-8 text-xs font-medium bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="relative">
                <ListFilter size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as 'All' | TVProgramCategory)}
                  aria-label="Filter by category"
                  className="w-full h-10 pl-9 pr-3 text-xs font-semibold bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-800 dark:text-slate-100 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-blue-500/40"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Chronological Program Lineup */}
          {scheduleLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-36 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl p-4"
                />
              ))}
            </div>
          ) : filteredDayPrograms.length === 0 ? (
            <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-12 text-center space-y-2.5">
              <Tv size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                No programs scheduled for {activeDay}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Adjust your search filter or add a new program to this day&apos;s broadcast grid.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDayPrograms.map((prog) => {
                const isLive = prog.status === 'LIVE';
                const isNext = prog.status === 'NEXT';
                const castTotal = castCountFor(prog);
                const reminderSet = Boolean(reminders[`${prog.id}_${activeDay}`]);

                return (
                  <div
                    key={`${prog.id}-${activeDay}`}
                    className={`bg-white dark:bg-[#0F172A] rounded-2xl border p-4 sm:p-5 shadow-xs transition-all flex flex-col justify-between gap-4 ${
                      isLive
                        ? 'border-rose-300 dark:border-rose-800/80 ring-1 ring-rose-500/20'
                        : 'border-slate-200 dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-3.5">
                      {/* Top Time + Status Badge + Icon-only Actions */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {isLive && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-bold uppercase tracking-wider">
                              <Radio size={11} />
                              <span>LIVE</span>
                            </span>
                          )}
                          {isNext && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 text-[11px] font-bold uppercase tracking-wider">
                              <span>NEXT</span>
                            </span>
                          )}
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums flex items-center gap-1">
                            <Clock size={13} className="text-slate-400" />
                            <span>
                              {prog.startLabel} – {prog.endLabel}
                            </span>
                          </span>
                        </div>

                        {/* Icon-Only Action Buttons */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleReminder(prog, activeDay)}
                            aria-label={reminderSet ? `Remove reminder for ${prog.title}` : `Set reminder for ${prog.title}`}
                            title={reminderSet ? 'Reminder active' : 'Set reminder'}
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                              reminderSet
                                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400'
                                : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-[#1E293B] text-slate-500 dark:text-slate-400 hover:text-blue-600'
                            }`}
                          >
                            {reminderSet ? <BellRing size={14} /> : <Bell size={14} />}
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(prog)}
                            disabled={!canManageSchedule}
                            aria-label={`Edit ${prog.title}`}
                            title={canManageSchedule ? 'Edit program' : 'Admin permission required'}
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:border-blue-300 dark:hover:border-blue-700 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Pencil size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!canManageSchedule) {
                                showNotice('Administrator permissions required to delete schedules.');
                                return;
                              }
                              setProgramToDelete(prog);
                            }}
                            disabled={!canManageSchedule}
                            aria-label={`Delete ${prog.title}`}
                            title={canManageSchedule ? 'Delete program' : 'Admin permission required'}
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-700 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Thumbnail + Program Metadata */}
                      <div className="flex items-start gap-3.5">
                        <img
                          src={prog.coverPhoto}
                          alt={prog.title}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = getProgramArtworkDataUri(
                              prog.title,
                              prog.category
                            );
                          }}
                          className="w-28 h-20 rounded-xl object-cover border border-slate-200 dark:border-[#1E293B] shrink-0"
                        />

                        <div className="min-w-0 flex-1 space-y-1">
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                            {prog.title}
                          </h3>
                          <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                            {prog.category} · {prog.channel || getDefaultChannelForCategory(prog.category)}
                            {prog.rating ? ` · ${prog.rating}` : ''}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                            {prog.hostOrStar}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                            {prog.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer: Remaining Time Progress Bar (when LIVE) + Cast Button */}
                    <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
                      {isLive ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] tabular-nums">
                            <span className="font-semibold text-rose-600 dark:text-rose-400">
                              On Air Now
                            </span>
                            <span className="font-bold text-slate-700 dark:text-slate-200">
                              {prog.remainingLabel}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-rose-600 transition-all duration-500"
                              style={{ width: `${prog.progressPercent}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="tabular-nums">{prog.remainingLabel}</span>
                          {castTotal > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedDramaForCast(prog)}
                              className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              <Users size={12} />
                              <span>View Cast ({castTotal})</span>
                            </button>
                          )}
                        </div>
                      )}
                      {isLive && castTotal > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedDramaForCast(prog)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          <Users size={12} />
                          <span>View Cast ({castTotal})</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ADD / EDIT SCHEDULE MODAL */}
      {isFormModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  {editingProgramId ? <Pencil size={17} /> : <Plus size={18} />}
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {editingProgramId ? 'Edit TV Program' : 'Add TV Program'}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Changes sync directly with Firestore schedule storage.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                aria-label="Close program form"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProgram} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Program Title *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  required
                  placeholder="e.g., Balitang Pambansa Primetime"
                  className="w-full h-10 px-3.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    End Time *
                  </label>
                  <input
                    type="time"
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    required
                    className="w-full h-10 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value as TVProgramCategory;
                      setFormCategory(nextCat);
                      if (!editingProgramId) {
                        setFormChannel(getDefaultChannelForCategory(nextCat));
                      }
                    }}
                    className="w-full h-10 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Channel
                  </label>
                  <input
                    type="text"
                    value={formChannel}
                    onChange={(e) => setFormChannel(e.target.value)}
                    placeholder="DMM Network HD"
                    className="w-full h-10 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Parental Rating
                  </label>
                  <select
                    value={formRating}
                    onChange={(e) => setFormRating(e.target.value as ParentalRating)}
                    className="w-full h-10 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white"
                  >
                    <option value="G">G (General)</option>
                    <option value="PG">PG (Parental Guidance)</option>
                    <option value="SPG">SPG (Strong Guidance)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Broadcast Days *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map((d) => {
                    const selected = formDays.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleToggleFormDay(d)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-[#1E293B] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {d.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Hosts / Starring Cast
                </label>
                <input
                  type="text"
                  value={formHostOrStar}
                  onChange={(e) => setFormHostOrStar(e.target.value)}
                  placeholder="Hosted by ..."
                  className="w-full h-10 px-3.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Program Cover Thumbnail URL or Upload (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={formCoverPhoto}
                    onChange={(e) => setFormCoverPhoto(e.target.value)}
                    placeholder="Leave blank for automatic broadcast cover artwork"
                    className="flex-1 h-10 px-3.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white"
                  />
                  <label className="h-10 px-3 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0">
                    <Upload size={14} />
                    <span>Upload</span>
                    <input type="file" accept="image/*" onChange={handleUploadThumbnail} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Describe the program format, topics, or storyline..."
                  className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E293B] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSaving}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Check size={14} />
                  <span>{formSaving ? 'Saving...' : editingProgramId ? 'Save Changes' : 'Add Program'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE SCHEDULE CONFIRMATION MODAL */}
      {programToDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Delete TV Program?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Are you sure you want to remove <strong>{programToDelete.title}</strong> ({programToDelete.startLabel} – {programToDelete.endLabel}) from the schedule?
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProgramToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E293B] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Program'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAMA CAST ROSTER MODAL */}
      {selectedDramaForCast && (() => {
        const tiers: { label: string; members: CastMember[] }[] = [
          { label: 'Lead Cast', members: selectedDramaForCast.cast || [] },
          { label: 'Supporting Cast', members: selectedDramaForCast.supportingCast || [] },
          { label: 'Recurring Cast', members: selectedDramaForCast.recurringCast || [] },
          { label: 'Guest Cast', members: selectedDramaForCast.guestCast || [] }
        ].filter((t) => t.members.length > 0);

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-slate-100 dark:border-[#1E293B] flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Cast &amp; Credits
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {selectedDramaForCast.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDramaForCast(null)}
                  aria-label="Close cast roster"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-5">
                {tiers.map((tier) => (
                  <div key={tier.label} className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Shield size={13} className="text-blue-600 dark:text-blue-400" />
                      <span>{tier.label}</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {tier.members.map((m, idx) => (
                        <div
                          key={`${tier.label}-${idx}`}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-[#1E293B]"
                        >
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {m.actor}
                          </div>
                          <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                            {m.character}
                          </div>
                          {m.notes && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {m.notes}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default TVScheduleView;
