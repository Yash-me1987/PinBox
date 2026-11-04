export type Platform = 'youtube' | 'instagram' | 'tiktok' | 'pinterest' | 'reddit' | 'x' | 'github' | 'website';

export type ReviewStatus = 'unreviewed' | 'in_progress' | 'reviewed' | 'completed' | 'archived';

export type Purpose = 'future_reference' | 'learn_this' | 'try_later' | 'project_inspiration' | 'purchase_later' | 'share';

export interface Reminder {
  enabled: boolean;
  dueDate?: string;
  intervalDays: number;
  status: 'pending' | 'overdue' | 'dismissed';
}

export interface LinkItem {
  id: string;
  displayId: string;
  url: string;
  normalizedUrl: string;
  title: string;
  description?: string;
  keywords: string[];
  platform: Platform;
  categoryId?: string;
  collectionId?: string;
  purpose?: Purpose;
  notes?: string;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  reminder?: Reminder;
  favorite?: boolean;
}
