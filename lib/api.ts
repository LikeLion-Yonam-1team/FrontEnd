import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as { apiBaseUrl?: string };
export const API_BASE_URL = extra.apiBaseUrl ?? 'http://localhost:4000';

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  // Per-field messages from the backend (e.g. { email: '...' }), for inline form errors.
  fields?: Record<string, string>;
  constructor(status: number, message: string, code?: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

let currentToken: string | null = null;
export function setApiToken(token: string | null) {
  currentToken = token;
}

// AuthContext registers a callback here so an expired/invalid session (401 on an
// authenticated request) triggers an automatic logout instead of a stuck screen.
let onUnauthorized: (() => void) | null = null;
export function setOnUnauthorized(cb: (() => void) | null) {
  onUnauthorized = cb;
}

// LocaleProvider keeps this in sync so the handful of client-generated fallback error
// strings below (network failure, no body from server) follow the UI language too —
// they never come from the backend, unlike the messages this module otherwise passes through as-is.
let currentApiLocale: 'ko' | 'en' = 'ko';
export function setApiLocale(locale: 'ko' | 'en') {
  currentApiLocale = locale;
}

const clientFallbackMessages = {
  ko: {
    network: '네트워크 연결을 확인하고 다시 시도해주세요.',
    generic: '요청을 처리하지 못했어요. 다시 시도해주세요.',
    icsDownload: '캘린더 파일을 내려받지 못했어요.',
  },
  en: {
    network: 'Please check your network connection and try again.',
    generic: 'Could not process the request. Please try again.',
    icsDownload: 'Could not download the calendar file.',
  },
};

export async function apiRequest<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const { method = 'GET', body } = options;
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(currentToken ? { Authorization: `Bearer ${currentToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiRequestError(0, clientFallbackMessages[currentApiLocale].network);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    // no body
  }

  if (!response.ok) {
    const message = data?.error?.message ?? clientFallbackMessages[currentApiLocale].generic;
    // Only auto-logout on a 401 for an already-authenticated request (not login/signup
    // itself failing), so a wrong password doesn't wipe an unrelated active session.
    if (response.status === 401 && currentToken && !path.startsWith('/auth/')) {
      onUnauthorized?.();
    }
    throw new ApiRequestError(response.status, message, data?.error?.code, data?.error?.fields);
  }

  return data as T;
}

// The .ics export endpoint returns raw text/calendar, not JSON, so it can't go through
// apiRequest (which always parses the body as JSON).
async function fetchIcsText(path: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: currentToken ? { Authorization: `Bearer ${currentToken}` } : {},
    });
  } catch {
    throw new ApiRequestError(0, clientFallbackMessages[currentApiLocale].network);
  }
  if (!response.ok) {
    let message = clientFallbackMessages[currentApiLocale].icsDownload;
    let code: string | undefined;
    try {
      const data = await response.json();
      message = data?.error?.message ?? message;
      code = data?.error?.code;
    } catch {
      // no JSON body
    }
    throw new ApiRequestError(response.status, message, code);
  }
  return response.text();
}

export const api = {
  signup: (email: string, password: string) => apiRequest<{ token: string; user: any }>('/auth/signup', { method: 'POST', body: { email, password } }),
  login: (email: string, password: string) => apiRequest<{ token: string; user: any }>('/auth/login', { method: 'POST', body: { email, password } }),

  me: () => apiRequest<{ user: any }>('/users/me'),
  updateTheme: (themeMode: string) => apiRequest<{ user: any }>('/users/me/theme', { method: 'PUT', body: { themeMode } }),
  updateProfile: (displayName: string) => apiRequest<{ user: any }>('/users/me', { method: 'PATCH', body: { displayName } }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ ok: boolean }>('/users/me/password', { method: 'POST', body: { currentPassword, newPassword } }),

  listProjects: (includeArchived = false) =>
    apiRequest<{ projects: any[] }>(`/projects${includeArchived ? '?includeArchived=true' : ''}`),
  createProject: (name: string, description: string, ownerCountryCode: string) =>
    apiRequest<{ project: any }>('/projects', { method: 'POST', body: { name, description, ownerCountryCode } }),
  getProject: (id: string) => apiRequest<{ project: any; members: any[]; myRole: string }>(`/projects/${id}`),
  deleteProject: (id: string) => apiRequest<void>(`/projects/${id}`, { method: 'DELETE' }),
  archiveProject: (id: string) => apiRequest<{ project: any }>(`/projects/${id}/archive`, { method: 'PATCH' }),
  unarchiveProject: (id: string) => apiRequest<{ project: any }>(`/projects/${id}/unarchive`, { method: 'PATCH' }),
  addMember: (projectId: string, email: string, role: string, countryCode: string) =>
    apiRequest<{ member: any }>(`/projects/${projectId}/members`, { method: 'POST', body: { email, role, countryCode } }),
  updateMember: (projectId: string, memberId: string, role: string, countryCode?: string) =>
    apiRequest<{ member: any }>(`/projects/${projectId}/members/${memberId}`, { method: 'PATCH', body: { role, countryCode } }),
  removeMember: (projectId: string, memberId: string) =>
    apiRequest<void>(`/projects/${projectId}/members/${memberId}`, { method: 'DELETE' }),
  rotateInviteCode: (projectId: string) => apiRequest<{ project: any }>(`/projects/${projectId}/invite/rotate`, { method: 'POST' }),
  getActivity: (projectId: string, limit = 20, offset = 0) =>
    apiRequest<{ activities: any[]; limit: number; offset: number }>(`/projects/${projectId}/activity?limit=${limit}&offset=${offset}`),
  getAnalytics: (projectId: string, days = 30) =>
    apiRequest<{
      meetingAnalysisCount: number;
      messageAnalysisCount: number;
      avgMessageRiskScore: number;
      rewriteAppliedRate: number;
      weeklyTrend: { weekStart: string; messageAnalysisCount: number; avgRiskScore: number }[];
      topIssues: { issue: string; count: number }[];
    }>(`/projects/${projectId}/analytics?days=${days}`),
  joinProject: (code: string, country: string) =>
    apiRequest<{ member: any; projectId: string }>('/projects/join', { method: 'POST', body: { code, country } }),
  getProjectSummary: (projectId: string) =>
    apiRequest<{
      memberCount: number;
      countryDistribution: Record<string, number>;
      latestMeetingAnalysis: { id: string; createdAt: string; hasRecommendedSlot: boolean } | null;
      latestMessageAnalysis: { id: string; createdAt: string; riskScore: number } | null;
    }>(`/projects/${projectId}/summary`),

  getPreference: (projectId: string) => apiRequest<{ preference: any }>(`/preferences/${projectId}`),
  savePreference: (projectId: string, body: any) => apiRequest<{ preference: any }>(`/preferences/${projectId}`, { method: 'PUT', body }),

  runMeetingAnalysis: (projectId: string, candidateSlots: any[], participantUserIds: string[]) =>
    apiRequest<{ analysis: any }>(`/meeting-analyses/${projectId}`, { method: 'POST', body: { candidateSlots, participantUserIds } }),
  getMeetingAnalysis: (id: string) => apiRequest<{ analysis: any }>(`/meeting-analyses/${id}`),
  selectMeetingSlot: (id: string, selectedSlot: any) =>
    apiRequest<{ analysis: any }>(`/meeting-analyses/${id}/select`, { method: 'PATCH', body: { selectedSlot } }),
  listMeetingAnalyses: (projectId: string, limit = 20, offset = 0) =>
    apiRequest<{ analyses: any[]; limit: number; offset: number }>(`/meeting-analyses/project/${projectId}?limit=${limit}&offset=${offset}`),
  suggestMeetingSlots: (projectId: string, participants: any[]) =>
    apiRequest<{ slots: { label: string; utcHour: number; score: number }[] }>(`/meeting-analyses/${projectId}/suggest-slots`, {
      method: 'POST',
      body: { participants },
    }),
  exportMeetingIcs: (analysisId: string) => fetchIcsText(`/meeting-analyses/${analysisId}/export.ics`),

  getCultureNorms: () =>
    apiRequest<{
      countries: {
        countryCode: string;
        countryName: string;
        lunchStartHour: number;
        lunchEndHour: number;
        workStartHour: number;
        workEndHour: number;
        nightMeetingAversion: number;
        directnessNorm: number;
        politenessExpectation: number;
        description: string;
      }[];
    }>('/culture-norms'),

  runMessageAnalysis: (projectId: string, text: string, recipientCountry: string, recipientRole: string) =>
    apiRequest<{ analysis: any; usedFallbackNorm: boolean }>(`/message-analyses/${projectId}`, { method: 'POST', body: { text, recipientCountry, recipientRole } }),
  applyMessageAnalysis: (id: string, status: 'applied' | 'kept_original') =>
    apiRequest<{ analysis: any }>(`/message-analyses/${id}/apply`, { method: 'PATCH', body: { status } }),
  listMessageAnalyses: (projectId: string, limit = 20, offset = 0) =>
    apiRequest<{ analyses: any[]; limit: number; offset: number }>(`/message-analyses/project/${projectId}?limit=${limit}&offset=${offset}`),
};
