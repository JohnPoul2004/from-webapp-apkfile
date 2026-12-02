export const parseDate = (dateInput: any): Date | null => {
  if (!dateInput) return null;
  let date: Date;
  if (typeof dateInput?.toDate === 'function') {
    try {
      date = dateInput.toDate();
    } catch {
      date = new Date(dateInput);
    }
  } else if (dateInput instanceof Date) {
    date = dateInput;
  } else if (typeof dateInput === 'object' && dateInput?.seconds !== undefined) {
    const millis = dateInput.seconds * 1000 + (dateInput.nanoseconds ? Math.floor(dateInput.nanoseconds / 1000000) : 0);
    date = new Date(millis);
  } else if (typeof dateInput === 'string' || typeof dateInput === 'number') {
    date = new Date(dateInput);
  } else {
    date = new Date(dateInput);
  }

  if (!date || isNaN(date.getTime())) return null;
  return date;
};

export const getRelativeTime = (dateInput: any): string => {
  const date = parseDate(dateInput);
  if (!date) return '';

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  // If clock skew or just created
  if (diffInSeconds < 30) return 'Just now';
  if (diffInSeconds < 60) return `${diffInSeconds}s ago`;

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return diffInMinutes === 1 ? '1 minute ago' : `${diffInMinutes} minutes ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return diffInHours === 1 ? '1 hour ago' : `${diffInHours} hours ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays} days ago`;

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return diffInWeeks === 1 ? '1 week ago' : `${diffInWeeks} weeks ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return diffInMonths === 1 ? '1 month ago' : `${diffInMonths} months ago`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return diffInYears === 1 ? '1 year ago' : `${diffInYears} years ago`;
};

export const getExactDateTime = (dateInput: any): string => {
  const date = parseDate(dateInput);
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
};

export const getCompactDateTime = (dateInput: any): string => {
  const date = parseDate(dateInput);
  if (!date) return '';
  try {
    const datePart = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
    const timePart = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
    return `${datePart} • ${timePart}`;
  } catch {
    return date.toLocaleString();
  }
};

export const getFormattedCreationDate = (
  dateInput: any
): { relativeText: string; exactTooltip: string; dateTimeText: string } | null => {
  if (!dateInput) return null;
  const date = parseDate(dateInput);
  if (!date) return null;
  const relativeText = getRelativeTime(date);
  const exactTooltip = getExactDateTime(date);
  const dateTimeText = getCompactDateTime(date);
  if (!relativeText) return null;
  return { relativeText, exactTooltip, dateTimeText };
};

export const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour >= 0 && hour < 4) return 'Midnight';
  if (hour >= 4 && hour < 11) return 'Morning';
  if (hour >= 11 && hour < 13) return 'Noontime';
  if (hour >= 13 && hour < 16) return 'Afternoon';
  if (hour >= 16 && hour < 18) return 'Late Afternoon';
  if (hour >= 18 && hour < 22) return 'Evening';
  return 'Late Night';
};

export const combinePublishDateTime = (
  publishDate?: string,
  publishTime?: string
): Date | null => {
  const dateStr = String(publishDate || '').trim();
  if (!dateStr) return null;
  const dateParts = dateStr.split('-');
  if (dateParts.length !== 3) {
    return parseDate(`${dateStr}${publishTime ? ` ${publishTime}` : ''}`);
  }
  const year = parseInt(dateParts[0], 10);
  const month = parseInt(dateParts[1], 10) - 1;
  const day = parseInt(dateParts[2], 10);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  let hours = 0;
  let minutes = 0;
  let seconds = 0;
  const timeStr = String(publishTime || '').trim();
  if (timeStr) {
    const timeParts = timeStr.split(':');
    hours = parseInt(timeParts[0] || '0', 10) || 0;
    minutes = parseInt(timeParts[1] || '0', 10) || 0;
    seconds = parseInt(timeParts[2] || '0', 10) || 0;
  }
  const combined = new Date(year, month, day, hours, minutes, seconds);
  return isNaN(combined.getTime()) ? null : combined;
};

export const formatDateInputString = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const formatTimeInputString = (date: Date): string => {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

export const formatViewDateTime = (dateInput: any): string => {
  const parsed = parseDate(dateInput);
  if (!parsed) return '';
  try {
    const datePart = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(parsed);
    const timePart = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(parsed);
    return `${datePart} at ${timePart}`;
  } catch {
    return parsed.toLocaleString();
  }
};

export const getPublishedAndEditedDateTime = (
  item: any
): {
  publishedDate: Date | null;
  editedDate: Date | null;
  publishedText: string;
  editedText: string;
} => {
  if (!item) {
    return { publishedDate: null, editedDate: null, publishedText: '', editedText: '' };
  }

  const createdRaw = item?.publishedAt || item?.createdAt || item?.date;
  const publishedDate =
    parseDate(createdRaw) || combinePublishDateTime(item?.publishDate, item?.publishTime);
  const originalCreatedDate = parseDate(item?.createdAt) || publishedDate;

  const updatedRaw = item?.updatedAt || item?.lastEditedAt || item?.editedAt;
  const updatedDate = parseDate(updatedRaw);
  const restoredDate = parseDate(item?.restoredAt);

  const publishedText = publishedDate ? formatViewDateTime(publishedDate) : '';

  let editedDate: Date | null = null;
  let editedText = '';
  if (updatedDate) {
    const differsFromCreated =
      !originalCreatedDate ||
      Math.abs(updatedDate.getTime() - originalCreatedDate.getTime()) > 2000;
    const isJustRestore =
      restoredDate && Math.abs(updatedDate.getTime() - restoredDate.getTime()) < 2000;
    if (differsFromCreated && !isJustRestore) {
      editedDate = updatedDate;
      editedText = formatViewDateTime(updatedDate);
    }
  }

  return { publishedDate, editedDate, publishedText, editedText };
};

