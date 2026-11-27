import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  HealthResponse,
  Incident,
  IncidentSeverity,
  MapOverviewResponse,
  RegionId,
  RegionInfo,
  Station,
  StationDeparturesResponse,
  TransportCategory,
} from '@transporte-es/shared';

const API_URL_STORAGE_KEY = '@transporte_es/api_url';
const FAVORITES_STORAGE_KEY = '@transporte_es/favorites';

export function getDefaultApiUrl(): string {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3001';
  }
  return 'http://localhost:3001';
}

export async function getStoredApiUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    return saved?.trim() || getDefaultApiUrl();
  } catch {
    return getDefaultApiUrl();
  }
}

export async function saveApiUrl(url: string): Promise<void> {
  const cleaned = url.trim().replace(/\/+$/, '');
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, cleaned);
}

export async function getFavoriteStationIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return ['adif-60000', 'crtm-moncloa'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleFavoriteStationId(stationId: string): Promise<string[]> {
  const current = await getFavoriteStationIds();
  const exists = current.includes(stationId);
  const next = exists ? current.filter((id) => id !== stationId) : [stationId, ...current];
  await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
  return next;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = await getStoredApiUrl();
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Error API (${response.status}): ${body || response.statusText}`);
  }

  return (await response.json()) as T;
}

export const apiClient = {
  getHealth: () => fetchJson<HealthResponse>('/api/health'),

  getRegions: () => fetchJson<{ regions: RegionInfo[] }>('/api/regions'),

  getStations: (params?: { region?: RegionId; mode?: TransportCategory; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.region && params.region !== 'todas') search.set('region', params.region);
    if (params?.mode) search.set('mode', params.mode);
    if (params?.q?.trim()) search.set('q', params.q.trim());
    const qs = search.toString();
    return fetchJson<{ stations: Station[]; total: number }>(
      `/api/stations${qs ? `?${qs}` : ''}`
    );
  },

  getStationDepartures: (stationId: string, mode?: TransportCategory) => {
    const qs = mode ? `?mode=${mode}` : '';
    return fetchJson<StationDeparturesResponse>(
      `/api/stations/${encodeURIComponent(stationId)}/departures${qs}`
    );
  },

  getIncidents: (params?: {
    region?: RegionId;
    mode?: TransportCategory;
    severity?: IncidentSeverity;
  }) => {
    const search = new URLSearchParams();
    if (params?.region && params.region !== 'todas') search.set('region', params.region);
    if (params?.mode) search.set('mode', params.mode);
    if (params?.severity) search.set('severity', params.severity);
    const qs = search.toString();
    return fetchJson<{ incidents: Incident[]; total: number; updatedAt: string }>(
      `/api/incidents${qs ? `?${qs}` : ''}`
    );
  },

  refreshIncidents: () =>
    fetchJson<{ refreshed: boolean; total: number; updatedAt: string }>(
      '/api/incidents/refresh',
      { method: 'POST' }
    ),

  getMapOverview: (params?: { region?: RegionId; mode?: TransportCategory }) => {
    const search = new URLSearchParams();
    if (params?.region) search.set('region', params.region);
    if (params?.mode) search.set('mode', params.mode);
    const qs = search.toString();
    return fetchJson<MapOverviewResponse>(`/api/map/overview${qs ? `?${qs}` : ''}`);
  },
};
