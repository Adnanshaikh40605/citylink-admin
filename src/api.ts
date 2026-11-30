const TOKEN_KEY = 'citylink_admin_token';

const PRODUCTION_API = 'https://city-link-production.up.railway.app';

export function getApiBase() {
  const fromEnv = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (fromEnv && fromEnv.trim()) return fromEnv.replace(/\/$/, '');
  // Local Vite proxy only. Production builds (Vercel) must call Railway.
  if (import.meta.env.DEV) return '/api';
  return PRODUCTION_API;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  // Let the browser set multipart boundaries for FormData uploads.
  if (
    !headers.has('Content-Type') &&
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${getApiBase()}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: text || 'Unexpected response.' };
  }

  if (!res.ok) {
    const message =
      typeof data === 'object' &&
      data &&
      'error' in data &&
      typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new ApiError(res.status, message);
  }

  return data as T;
}

export type AdminUser = {
  id: string;
  name: string;
  /** Intentionally omitted from admin list/detail responses for privacy. */
  email?: string;
  phone?: string;
  profileImage?: string | null;
  role: 'USER' | 'ADMIN';
  username?: string | null;
  nickname?: string | null;
  followers?: number;
  following?: number;
  isPublic?: boolean;
  status: string;
  createdAt: string;
  watchHistoryCount?: number;
};

export type PageResult<T> = {
  data: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type Tournament = {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  startDate: string;
  endDate: string;
  featured: boolean;
  dailyUpdate?: boolean;
  published: boolean;
  matchCount?: number;
};

export type Match = {
  id: string;
  tournamentId: string;
  tournamentName: string;
  teamA: string;
  teamB: string;
  startAt: string;
  venue: string;
  thumbnail: string;
  description: string;
  status: string;
  videoSource?: 'YOUTUBE' | 'UPLOAD';
  youtubeVideoId: string | null;
  videoFileUrl?: string | null;
  featured: boolean;
  dailyUpdate?: boolean;
  published: boolean;
  photoCount?: number;
  photos?: Photo[];
};

export type Photo = {
  id: string;
  matchId: string;
  imageUrl: string;
  caption: string | null;
  sortOrder: number;
  published: boolean;
  matchTitle?: string;
};

export type NewsItem = {
  id: string;
  title: string;
  description: string;
  contentType?: 'IMAGE' | 'VIDEO';
  videoSource?: 'YOUTUBE' | 'UPLOAD';
  thumbnail: string;
  youtubeVideoId: string | null;
  videoFileUrl?: string | null;
  publishedAt: string;
  featured: boolean;
  dailyUpdate?: boolean;
  published: boolean;
};

export type ShowItem = {
  id: string;
  title: string;
  description: string;
  category: 'EVENTS' | 'PODCAST' | 'FILMS' | 'EDUCATION';
  videoSource: 'YOUTUBE' | 'UPLOAD';
  youtubeVideoId: string | null;
  videoFileUrl: string | null;
  thumbnail: string;
  duration: string;
  collectionId?: string | null;
  views: number;
  featured: boolean;
  dailyUpdate?: boolean;
  published: boolean;
  publishedAt: string;
};

export type CollectionItem = {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  category: 'EVENTS' | 'PODCAST' | 'FILMS' | 'EDUCATION';
  published: boolean;
  featured: boolean;
  videoCount?: number;
};

export type DailyUpdateItem = {
  id: string;
  title: string;
  description: string;
  contentType: 'IMAGE' | 'VIDEO';
  imageUrl: string | null;
  videoSource?: 'YOUTUBE' | 'UPLOAD';
  youtubeVideoId: string | null;
  videoFileUrl?: string | null;
  thumbnail: string;
  published: boolean;
  featured: boolean;
  sourceType?: string | null;
  sourceId?: string | null;
  publishedAt: string;
};

export type PollOptionItem = {
  id: string;
  label: string;
  imageUrl: string;
  votes: number;
  percentage: number;
};

export type PollItem = {
  id: string;
  question: string;
  description: string;
  category: 'EVENTS' | 'PODCAST' | 'FILMS' | 'EDUCATION';
  banner: string;
  status: 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'CLOSED';
  showResultsDuring: boolean;
  startsAt: string;
  endsAt: string;
  matchId: string | null;
  totalVotes: number;
  winner: string | null;
  options: PollOptionItem[];
};

export type BroadcastItem = {
  id: string;
  title: string;
  message: string;
  published: boolean;
  publishedAt: string;
  pushStatus: string;
};

export type AdPlacement = 'home' | 'live' | 'news' | 'match' | 'profile';
export type AdStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'PAUSED' | 'EXPIRED';

export type AdvertisementItem = {
  id: string;
  name: string;
  advertiser: string;
  imageUrl: string;
  headline: string;
  description: string;
  destinationUrl: string;
  placement: AdPlacement;
  status: AdStatus;
  priority: number;
  startsAt: string | null;
  endsAt: string | null;
  impressions: number;
  clicks: number;
  createdAt: string;
  updatedAt: string;
};

export type DashboardTotals = {
  tournaments: number;
  upcomingMatches: number;
  liveMatches: number;
  completedMatches: number;
  publishedNews: number;
  users: number;
};
