export type Role = 'USER' | 'ASTROLOGER' | 'ADMIN';
export type Mode = 'AUDIO' | 'CHAT' | 'VIDEO';

export type Principal = {
  id: string;
  role: Role;
  status: string;
  name: string;
  mobile: string;
};

export type Session = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  principal: Principal;
};

export type ApiError = {
  error: string;
  details?: unknown;
};

export type OtpPurpose = 'LOGIN' | 'SIGNUP';

export type OtpRequestResponse = {
  requestId: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  devOtp?: string;
};

export type OtpVerifyResponse = {
  verificationToken: string;
  expiresInSeconds: number;
};

export type SendOtpDto = {
  mobile: string;
  role: Role;
  purpose?: OtpPurpose;
};

export type VerifyOtpDto = {
  mobile: string;
  otp: string;
  role: Role;
  purpose?: OtpPurpose;
};

export type SignupDto = {
  verificationToken: string;
  role: Role;
  name: string;
  dob?: string;
  birthTime?: string;
  birthPlace?: string;
  gender?: string;
  email?: string;
  experienceYears?: number;
  languages?: string[];
  specialities?: string[];
  certificates?: string[];
  termsAccepted?: boolean;
};

export type LoginDto = {
  verificationToken: string;
  role: Role;
};

export type RefreshDto = {
  refreshToken: string;
};

export type AuthMeResponse = {
  principal: Principal;
  profile: unknown;
};

export type UserPreferences = {
  language?: string;
  notificationTime?: string;
  dailyHoroscope?: boolean;
  [key: string]: unknown;
};

export type UserMe = {
  id: string;
  name: string;
  mobile: string;
  email?: string | null;
  avatarUrl?: string | null;
  status?: string;
  dob?: string | null;
  birthTime?: string | null;
  birthPlace?: string | null;
  gender?: string | null;
  timeUnknown?: boolean;
  profileCompleted?: boolean;
  preferences?: UserPreferences;
  [key: string]: unknown;
};

export type PatchUserMeDto = {
  name?: string;
};

export type SaveBirthDetailsDto = {
  name?: string;
  dob: string;
  birthTime: string;
  birthPlace: string;
  gender: string;
  timeUnknown?: boolean;
};

export type PatchPreferencesDto = {
  language?: string;
  notificationTime?: string;
  dailyHoroscope?: boolean;
};

export type Kundali = {
  [key: string]: unknown;
};

export type DailyContent = {
  date?: string;
  rashi?: string;
  [key: string]: unknown;
};

export type Offer = {
  id: string;
  title?: string;
  description?: string;
  [key: string]: unknown;
};

export type SupportConfig = {
  email: string;
  phone: string;
  responseSla: string | number;
  faqUrl?: string;
  [key: string]: unknown;
};

export type AstrologerCard = {
  id: string;
  name: string;
  rating?: number;
  price?: number;
  online?: boolean;
  languages?: string[];
  specialities?: string[];
  [key: string]: unknown;
};

export type Review = {
  id: string;
  rating: number;
  review?: string;
  tags?: string[];
  userName?: string;
  createdAt?: string;
  [key: string]: unknown;
};

export type AstrologerDetail = AstrologerCard & {
  bio?: string;
  reviews?: Review[];
  availability?: Availability;
  [key: string]: unknown;
};

export type AvailabilitySlot = {
  day?: string;
  start?: string;
  end?: string;
  enabled?: boolean;
  [key: string]: unknown;
};

export type Availability = {
  online?: boolean;
  audio?: boolean;
  chat?: boolean;
  video?: boolean;
  breakUntil?: string | null;
  schedule?: AvailabilitySlot[];
  [key: string]: unknown;
};

export type Performance = {
  [key: string]: unknown;
};

export type Earnings = {
  [key: string]: unknown;
};

export type Payout = {
  id: string;
  amount?: number;
  status?: string;
  createdAt?: string;
  [key: string]: unknown;
};

export type AstrologerMe = AstrologerDetail & {
  email?: string | null;
  mobile?: string;
  status?: string;
  [key: string]: unknown;
};

export type AstrologerListParams = {
  q?: string;
  onlineOnly?: boolean;
  specialty?: string;
  language?: string;
  limit?: number;
  cursor?: string;
};

export type PatchAstrologerMeDto = {
  name?: string;
  bio?: string;
  languages?: string[];
  specialities?: string[];
  avatarUrl?: string;
  consultationRatePerMin?: number;
  chatRatePerMin?: number;
  videoRatePerMin?: number;
  [key: string]: unknown;
};

export type PatchAvailabilityDto = {
  online?: boolean;
  audio?: boolean;
  chat?: boolean;
  video?: boolean;
  schedule?: AvailabilitySlot[];
};

export type ConsultationStatus = 'REQUESTED' | 'ACCEPTED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'REJECTED' | string;

export type Consultation = {
  id: string;
  astrologerId?: string;
  userId?: string;
  mode: Mode;
  status: ConsultationStatus;
  topic?: string | null;
  requestedAt?: string;
  acceptedAt?: string | null;
  endedAt?: string | null;
  [key: string]: unknown;
};

export type ConsultationHistory = Consultation & {
  [key: string]: unknown;
};

export type CreateConsultationDto = {
  astrologerId: string;
  mode: Mode;
  topic?: string;
};

export type RateConsultationDto = {
  rating: number;
  review?: string;
  tags?: string[];
};

export type SaveSummaryDto = {
  aiSummary: string;
  category?: string;
  isSolved?: boolean;
  astrologerNotes?: string;
};

export type Message = {
  id: string;
  consultationId?: string;
  senderId?: string;
  senderRole?: Role;
  body: string;
  type?: string;
  createdAt?: string;
  [key: string]: unknown;
};

export type SendMessageDto = {
  body: string;
  type?: string;
};

export type ConsultationNote = {
  id?: string;
  remedyType?: string;
  body: string;
  [key: string]: unknown;
};

export type AddNoteDto = {
  remedyType: string;
  body: string;
};

export type ConsultationListParams = {
  type?: string;
  status?: string;
  limit?: number;
  cursor?: string;
};

export type WalletEntry = {
  id: string;
  amount: number;
  type?: string;
  direction?: string;
  status?: string;
  createdAt?: string;
  [key: string]: unknown;
};

export type Wallet = {
  balance: number;
  entries?: WalletEntry[];
  [key: string]: unknown;
};

export type Transaction = WalletEntry;

export type RechargeOrderDto = {
  amount: number;
  method?: string;
};

export type RechargeOrder = {
  orderId: string;
  amount: number;
  gst?: number;
  total?: number;
  provider?: string;
  paymentParams?: Record<string, unknown>;
  [key: string]: unknown;
};

export type ConfirmRechargeDto = {
  orderId: string;
  providerReference?: string;
};

export type ConfirmRechargeResponse = {
  balance: number;
  entry: Transaction;
  [key: string]: unknown;
};

export type Remedy = {
  id: string;
  title?: string;
  description?: string;
  type?: string;
  [key: string]: unknown;
};

export type Quotation = {
  id: string;
  userId?: string;
  astrologerId?: string;
  consultationId?: string;
  poojaName: string;
  amount: number;
  notes?: string;
  remedyType?: string;
  status?: string;
  createdAt?: string;
  [key: string]: unknown;
};

export type CreateQuoteDto = {
  userId: string;
  consultationId?: string;
  poojaName: string;
  amount: number;
  notes?: string;
  remedyType?: string;
};

export type ShareQuotationResponse = {
  whatsappUrl: string;
  [key: string]: unknown;
};

export type PayQuotationResponse = {
  orderId: string;
  amount: number;
  gst?: number;
  total?: number;
  paymentParams?: Record<string, unknown>;
  [key: string]: unknown;
};

export type AppNotification = {
  id: string;
  title?: string;
  body?: string;
  type?: string;
  read?: boolean;
  createdAt?: string;
  [key: string]: unknown;
};

export type NotificationListResponse = {
  items: AppNotification[];
  unreadCount: number;
  nextCursor?: string | null;
};

export type RegisterDeviceDto = {
  token: string;
  platform: 'IOS' | 'ANDROID' | 'WEB' | string;
};

export type SupportTicket = {
  id: string;
  subject: string;
  description: string;
  category?: string;
  status?: string;
  createdAt?: string;
  [key: string]: unknown;
};

export type CreateTicketDto = {
  subject: string;
  description: string;
  category?: string;
};

export type Paginated<T> = {
  items: T[];
  nextCursor?: string | null;
};
