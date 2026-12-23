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

export const USER_PROFILES: UserProfile[] = [
  {
    id: 'user-1',
    name: 'Priya Sharma',
    city: 'Mumbai',
    calls: 12,
    balance: '₹1,240',
    status: 'active',
    avatar: 'mint',
    initials: 'PS',
  },
  {
    id: 'user-2',
    name: 'Arjun Mehta',
    city: 'Pune',
    calls: 4,
    balance: '₹85',
    status: 'low-balance',
    avatar: 'pink',
    initials: 'AM',
  },
  {
    id: 'user-3',
    name: 'Neha Kapoor',
    city: 'Delhi',
    calls: 8,
    balance: '₹2,100',
    status: 'special',
    avatar: 'yellow',
    initials: 'NK',
  },
  {
    id: 'user-4',
    name: 'Rohan Desai',
    city: 'Ahmedabad',
    calls: 1,
    balance: '₹500',
    status: 'new',
    avatar: 'neutral',
    initials: 'RD',
  },
];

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

export const KPI_METRICS: KpiMetric[] = [
  {
    id: 'active-users',
    label: 'Active users',
    value: '12,480',
    sublabel: 'Logged-in web & platform users',
  },
  {
    id: 'live-calls',
    label: 'Live calls now',
    value: '86',
    sublabel: 'Across Audio, Chat & Video',
    hasLiveDot: true,
  },
  {
    id: 'revenue-today',
    label: 'Revenue today',
    value: '₹1.98L',
    sublabel: '886 completed sessions',
  },
  {
    id: 'revenue-7d',
    label: '7-day revenue',
    value: '₹11.4L',
    sublabel: '5,066 total sessions (Mon–Today)',
  },
];

export const REVENUE_7_DAYS: RevenuePoint[] = [
  { day: 'Mon', fullDay: 'Monday', amountLakhs: 1.38, calls: 612 },
  { day: 'Tue', fullDay: 'Tuesday', amountLakhs: 1.52, calls: 668 },
  { day: 'Wed', fullDay: 'Wednesday', amountLakhs: 1.42, calls: 634 },
  { day: 'Thu', fullDay: 'Thursday', amountLakhs: 1.68, calls: 742 },
  { day: 'Fri', fullDay: 'Friday', amountLakhs: 1.58, calls: 705 },
  { day: 'Sat', fullDay: 'Saturday', amountLakhs: 1.84, calls: 819 },
  { day: 'Today', fullDay: 'Today', amountLakhs: 1.98, calls: 886, isToday: true },
];

export const TOP_RATED_ASTROLOGERS: AstrologerEntry[] = [
  {
    id: 'acharya-ravi',
    name: 'Acharya Ravi',
    specialty: 'Vedic & Kundli Matching',
    rating: 4.9,
    analysedCount: 318,
    status: 'In call',
  },
  {
    id: 'pt-meena',
    name: 'Pt. Meena',
    specialty: 'Tarot & Career Guidance',
    rating: 4.8,
    analysedCount: 284,
    status: 'In call',
  },
  {
    id: 'sri-kiran',
    name: 'Sri Kiran',
    specialty: 'KP Astrology & Vastu',
    rating: 4.7,
    analysedCount: 219,
    status: 'In call',
  },
  {
    id: 'guru-sai',
    name: 'Guru Sai',
    specialty: 'Prashna & Numerology',
    rating: 4.7,
    analysedCount: 241,
    status: 'Online',
  },
];

export const MOST_ANALYSED_ASTROLOGERS: AstrologerEntry[] = [
  TOP_RATED_ASTROLOGERS[0],
  TOP_RATED_ASTROLOGERS[1],
  TOP_RATED_ASTROLOGERS[3],
  TOP_RATED_ASTROLOGERS[2],
];

export const RATING_DROP_ASTROLOGERS: AstrologerEntry[] = [
  {
    id: 'pt-raghav',
    name: 'Pt. Raghav',
    specialty: 'Vedic Remedies',
    rating: 4.1,
    previousRating: 4.6,
    analysedCount: 164,
    ratingDropReason: '3 consecutive 2-star reviews citing rushed call endings',
    status: 'Review',
  },
  {
    id: 'mahesh-v',
    name: 'Mahesh V.',
    specialty: 'Gemology & Horoscope',
    rating: 4.0,
    previousRating: 4.5,
    analysedCount: 142,
    ratingDropReason: 'High disconnect rate on audio consultations over 10 mins',
    status: 'Review',
  },
];

export const LIVE_CALLS: LiveCallEntry[] = [
  {
    id: 'call-1',
    clientName: 'Priya S.',
    astrologerName: 'Acharya Ravi',
    initialSeconds: 4 * 60 + 32,
    channel: 'Audio',
    topic: 'Kundli & Marriage Timing',
    quality: 'HD',
  },
  {
    id: 'call-2',
    clientName: 'Anil R.',
    astrologerName: 'Pt. Meena',
    initialSeconds: 8 * 60 + 10,
    channel: 'Chat',
    topic: 'Career Switch Reading',
    quality: 'Stable',
  },
  {
    id: 'call-3',
    clientName: 'Kavya M.',
    astrologerName: 'Sri Kiran',
    initialSeconds: 2 * 60 + 45,
    channel: 'Video (special)',
    topic: 'Vastu & Griha Pravesh',
    quality: 'HD',
  },
  {
    id: 'call-4',
    clientName: 'Rohan D.',
    astrologerName: 'Guru Sai',
    initialSeconds: 5 * 60 + 19,
    channel: 'Audio',
    topic: 'Numerology Name Check',
    quality: 'HD',
  },
  {
    id: 'call-5',
    clientName: 'Sneha T.',
    astrologerName: 'Acharya Ravi',
    initialSeconds: 1 * 60 + 54,
    channel: 'Video (special)',
    topic: 'Annual Transit Review',
    quality: 'HD',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    title: '2 astrologers with rating drop',
    detail: 'Pt. Raghav (-0.5) and Mahesh V. (-0.5) flagged by AstroConnect QA.',
    timeAgo: '6m ago',
    unread: true,
    tone: 'warning',
  },
  {
    id: 'n2',
    title: 'Peak concurrent calls reached',
    detail: '86 active sessions running across Audio, Chat, and Video (special).',
    timeAgo: '18m ago',
    unread: true,
    tone: 'live',
  },
  {
    id: 'n3',
    title: 'Daily revenue milestone',
    detail: 'Today revenue crossed ₹1.98L (+7.6% vs Saturday).',
    timeAgo: '1h ago',
    unread: false,
    tone: 'info',
  },
];
