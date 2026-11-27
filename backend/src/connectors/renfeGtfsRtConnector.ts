import type { ConnectorStatus, Incident, RegionId } from '@transporte-es/shared';

interface RenfeAlertEntity {
  id?: string;
  alert?: {
    headerText?: {
      translation?: Array<{ text?: string; language?: string }>;
    };
    descriptionText?: {
      translation?: Array<{ text?: string; language?: string }>;
    };
    informedEntity?: Array<{
      routeId?: string;
      stopId?: string;
    }>;
  };
}

interface RenfeAlertsFeed {
  header?: { timestamp?: string | number };
  entity?: RenfeAlertEntity[];
}

const RENFE_ALERTS_URL = 'https://gtfsrt.renfe.com/alerts.json';
const CACHE_TTL_MS = 60_000;

export class RenfeGtfsRtConnector {
  private cachedIncidents: Incident[] = [];
  private lastFetchMs = 0;
  private lastSuccessIso?: string;
  private liveAvailable = false;

  constructor(private readonly enabled: boolean) {}

  getStatus(): ConnectorStatus {
    if (!this.enabled) {
      return {
        id: 'renfe-gtfs-rt',
        name: 'Renfe GTFS-RT (Tiempo Real)',
        scope: 'Nacional (Cercanías, Rodalies, MD, AVE)',
        status: 'hybrid',
        details: 'Desactivado por configuración; usando datos base de horarios y vías.',
      };
    }

    return {
      id: 'renfe-gtfs-rt',
      name: 'Renfe GTFS-RT (Tiempo Real)',
      scope: 'Nacional (Cercanías, Rodalies, MD, AVE)',
      status: this.liveAvailable ? 'live' : 'hybrid',
      lastSyncAt: this.lastSuccessIso,
      details: this.liveAvailable
        ? `Conectado a ${RENFE_ALERTS_URL} (${this.cachedIncidents.length} alertas activas)`
        : 'Modo híbrido con respaldo automático si el feed externo no responde.',
    };
  }

  async getLiveIncidents(forceRefresh = false): Promise<Incident[]> {
    if (!this.enabled) {
      return [];
    }

    const now = Date.now();
    if (!forceRefresh && this.lastFetchMs > 0 && now - this.lastFetchMs < CACHE_TTL_MS) {
      return this.cachedIncidents;
    }

    this.lastFetchMs = now;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const response = await fetch(RENFE_ALERTS_URL, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        this.liveAvailable = false;
        return this.cachedIncidents;
      }

      const feed = (await response.json()) as RenfeAlertsFeed;
      const entities = Array.isArray(feed.entity) ? feed.entity : [];
      const parsed: Incident[] = [];

      for (const item of entities.slice(0, 25)) {
        const alert = item.alert;
        if (!alert) continue;

        const title =
          this.pickSpanishText(alert.headerText?.translation) ||
          'Aviso en servicio ferroviario Renfe';
        const description =
          this.pickSpanishText(alert.descriptionText?.translation) || title;
        const lines = Array.from(
          new Set(
            (alert.informedEntity ?? [])
              .map((e) => e.routeId)
              .filter((r): r is string => Boolean(r))
          )
        );

        parsed.push({
          id: `renfe-rt-${item.id ?? parsed.length + 1}`,
          title: title.slice(0, 120),
          description: description.slice(0, 400),
          region: this.inferRegion(`${title} ${description}`),
          category: 'renfe',
          operator: 'Renfe (GTFS-RT)',
          affectedLines: lines.length > 0 ? lines.slice(0, 6) : ['Renfe'],
          affectedStationIds: [],
          severity: this.inferSeverity(`${title} ${description}`),
          updatedAt: new Date().toISOString(),
          source: 'renfe_gtfs_rt',
        });
      }

      this.cachedIncidents = parsed;
      this.liveAvailable = true;
      this.lastSuccessIso = new Date().toISOString();
      return parsed;
    } catch {
      this.liveAvailable = false;
      return this.cachedIncidents;
    }
  }

  private pickSpanishText(
    translations?: Array<{ text?: string; language?: string }>
  ): string | undefined {
    if (!translations || translations.length === 0) return undefined;
    const es = translations.find((t) =>
      (t.language ?? '').toLowerCase().startsWith('es')
    );
    return (es?.text ?? translations[0]?.text)?.trim();
  }

  private inferRegion(text: string): Exclude<RegionId, 'todas'> | 'nacional' {
    const lower = text.toLowerCase();
    if (lower.includes('madrid') || lower.includes('atocha') || lower.includes('chamart')) {
      return 'madrid';
    }
    if (lower.includes('barcelona') || lower.includes('rodalies') || lower.includes('sants')) {
      return 'cataluna';
    }
    if (lower.includes('sevilla') || lower.includes('málaga') || lower.includes('malaga')) {
      return 'andalucia';
    }
    if (lower.includes('valencia') || lower.includes('valència') || lower.includes('alicante')) {
      return 'valencia';
    }
    if (lower.includes('bilbao') || lower.includes('donostia') || lower.includes('euskadi')) {
      return 'pais_vasco';
    }
    if (lower.includes('zaragoza') || lower.includes('aragón')) {
      return 'aragon';
    }
    if (lower.includes('santiago') || lower.includes('vigo') || lower.includes('coruña')) {
      return 'galicia';
    }
    if (lower.includes('oviedo') || lower.includes('gijón') || lower.includes('asturias')) {
      return 'asturias';
    }
    return 'nacional';
  }

  private inferSeverity(text: string): Incident['severity'] {
    const lower = text.toLowerCase();
    if (
      lower.includes('interrumpid') ||
      lower.includes('suspendid') ||
      lower.includes('corte') ||
      lower.includes('suprimid')
    ) {
      return 'critical';
    }
    if (lower.includes('retraso') || lower.includes('demora') || lower.includes('avería')) {
      return 'moderate';
    }
    return 'info';
  }
}
