import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getScoreColor(score: number): string {
  if (score >= 8) return 'text-sage-600 dark:text-sage-400';
  if (score >= 6) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-500 dark:text-rose-400';
}

export function getScoreBg(score: number): string {
  if (score >= 8) return 'bg-sage-100 text-sage-700 dark:bg-emerald-950 dark:text-emerald-300 dark:border dark:border-emerald-700';
  if (score >= 6) return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 dark:border dark:border-amber-700';
  return 'bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300 dark:border dark:border-rose-700';
}

export function getDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case 'Beginner': return 'badge-sage';
    case 'Intermediate': return 'badge-amber';
    case 'Advanced': return 'badge-rose';
    default: return 'badge-sage';
  }
}

export function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    'Technical': '⚙️',
    'HR': '👔',
    'Behavioral': '🤝',
    'Project-Based': '🗂️',
    'Coding': '💻',
    'Mixed': '🎯',
  };
  return icons[category] || '📋';
}

export function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as { response?: { data?: { detail?: string } } };
    return axiosError.response?.data?.detail || 'An error occurred';
  }
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred';
}
