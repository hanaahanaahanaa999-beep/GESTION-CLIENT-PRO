import { INITIAL_MOCK_DATA } from '../data/mockData';
import type { AppData } from '../types';

const STORAGE_KEY = 'gestion_client_pro_maroc_v1';

export function loadAppData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveAppData(INITIAL_MOCK_DATA);
      return INITIAL_MOCK_DATA;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!Array.isArray(parsed.clients) || !Array.isArray(parsed.demandes)) {
      saveAppData(INITIAL_MOCK_DATA);
      return INITIAL_MOCK_DATA;
    }
    const seedById = new Map(INITIAL_MOCK_DATA.demandes.map((d) => [d.id, d]));
    let migrated = false;
    const demandes = parsed.demandes.map((d) => {
      let next = d;
      if (!('dateLimite' in d)) {
        const seed = seedById.get(d.id);
        if (seed?.dateLimite) {
          migrated = true;
          next = { ...next, dateLimite: seed.dateLimite };
        }
      }
      if (!Array.isArray(next.historiqueStatuts)) {
        const seed = seedById.get(d.id);
        migrated = true;
        next = {
          ...next,
          historiqueStatuts: seed ? seed.historiqueStatuts : [],
        };
      }
      return next;
    });
    const result: AppData = {
      clients: parsed.clients,
      demandes,
    };
    if (migrated) {
      saveAppData(result);
    }
    return result;
  } catch {
    return INITIAL_MOCK_DATA;
  }
}

export function saveAppData(data: AppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetAppData(): AppData {
  saveAppData(INITIAL_MOCK_DATA);
  return INITIAL_MOCK_DATA;
}

export function generateClientId(existingIds: string[]): string {
  let num = existingIds.length + 1;
  while (existingIds.includes(`cli-${String(num).padStart(2, '0')}`)) {
    num += 1;
  }
  return `cli-${String(num).padStart(2, '0')}`;
}

export function generateDemandeId(existingIds: string[]): string {
  let max = 1041;
  for (const id of existingIds) {
    const match = id.match(/^DEM-(\d+)$/);
    if (match) {
      const val = Number.parseInt(match[1], 10);
      if (val > max) max = val;
    }
  }
  return `DEM-${max + 1}`;
}

export function formatDateFr(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('fr-MA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatDateTimeFr(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('fr-MA', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function getTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isDemandeEnRetard(
  demande: Pick<AppData['demandes'][number], 'statut' | 'dateLimite'>,
  referenceYmd: string = getTodayYmd()
): boolean {
  if (demande.statut === 'Résolue') return false;
  if (!demande.dateLimite) return false;
  return demande.dateLimite < referenceYmd;
}

export function formatDateLimiteFr(ymd?: string): string {
  if (!ymd) return '—';
  const match = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymd;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const localDate = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('fr-MA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(localDate);
}

export function formatDateTimeFullFr(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('fr-MA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

