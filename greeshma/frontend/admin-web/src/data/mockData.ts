export type NavTab =
  | 'dashboard'
  | 'monitor'
  | 'astrologers'
  | 'detail-astrologer'
  | 'applicant-review'
  | 'alerts'
  | 'rankings'
  | 'finance'
  | 'levels'
  | 'quotations'
  | 'settings'
  | 'users'
  | 'user-details';

export type CallChannel = 'Audio' | 'Chat' | 'Video (special)';

export interface UserProfile {
  id: string;
  name: string;
  city: string;
  calls: number;
  balance: string;
  status: 'active' | 'low-balance' | 'special' | 'new' | 'blocked';
  avatar: 'mint' | 'neutral' | 'yellow' | 'pink';
  initials: string;
}
export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  sublabel?: string;
  hasLiveDot?: boolean;
}

export interface RevenuePoint {
  day: string;
  fullDay: string;
  amountLakhs: number;
  calls: number;
  isToday?: boolean;
}

export interface AstrologerEntry {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  previousRating?: number;
  analysedCount: number;
  ratingDropReason?: string;
  status: 'Online' | 'In call' | 'Review';
}

export interface LiveCallEntry {
  id: string;
  clientName: string;
  astrologerName: string;
  initialSeconds: number;
  channel: CallChannel;
  topic: string;
  quality: 'HD' | 'Stable';
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  unread: boolean;
  tone: 'warning' | 'live' | 'info';
}
