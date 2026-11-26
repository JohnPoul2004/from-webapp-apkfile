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

export const getFormattedCreationDate = (
  dateInput: any
): { relativeText: string; exactTooltip: string } | null => {
  if (!dateInput) return null;
  const date = parseDate(dateInput);
  if (!date) return null;
  const relativeText = getRelativeTime(date);
  const exactTooltip = getExactDateTime(date);
  if (!relativeText) return null;
  return { relativeText, exactTooltip };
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
