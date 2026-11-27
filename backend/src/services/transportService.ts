import type {
  ConnectorStatus,
  Departure,
  DepartureStatus,
  Incident,
  IncidentSeverity,
  MapOverviewResponse,
  RegionId,
  RegionInfo,
  Station,
  StationDeparturesResponse,
  TransportCategory,
} from '@transporte-es/shared';
import {
  BASELINE_INCIDENTS,
  DEPARTURE_TEMPLATES,
  DepartureTemplate,
  MAP_CORRIDORS,
  REGION_CENTERS,
  REGIONS_META,
  STATIONS_CATALOG,
} from '../data/spainCatalog';
import { NapSpainConnector } from '../connectors/napConnector';
import { RenfeGtfsRtConnector } from '../connectors/renfeGtfsRtConnector';

export class TransportService {
  private readonly renfeConnector: RenfeGtfsRtConnector;
  private readonly napConnector: NapSpainConnector;

  constructor(options?: { enableLiveRenfe?: boolean; napApiKey?: string }) {
    this.renfeConnector = new RenfeGtfsRtConnector(options?.enableLiveRenfe ?? false);
    this.napConnector = new NapSpainConnector(options?.napApiKey);
  }

  getConnectorsStatus(): ConnectorStatus[] {
    return [
      this.renfeConnector.getStatus(),
      {
        id: 'adif-vias',
        name: 'Adif Estaciones (Vías de salida)',
        scope: 'Red ferroviaria nacional Renfe/Adif',
        status: 'hybrid',
        lastSyncAt: new Date().toISOString(),
        details: 'Asignación de vías y zonas de embarque para estaciones principales de España.',
      },
      {
        id: 'consorcios-buses',
        name: 'Consorcios Regionales (Dársenas Intercambiadores)',
        scope: 'Madrid (CRTM), Cataluña (ATM), Andalucía (CTAN), Valencia (ATMV), País Vasco, Aragón, Galicia, CyL, Asturias',
        status: 'hybrid',
        lastSyncAt: new Date().toISOString(),
        details: 'Dársenas, plantas e islas de salida para buses intermunicipales y largo recorrido.',
      },
      this.napConnector.getStatus(),
    ];
  }

  async getIncidents(filters?: {
    region?: RegionId;
    mode?: TransportCategory;
    severity?: IncidentSeverity;
    forceRefresh?: boolean;
  }): Promise<Incident[]> {
    const liveRenfe = await this.renfeConnector.getLiveIncidents(filters?.forceRefresh);
    const merged = [...liveRenfe, ...BASELINE_INCIDENTS];

    return merged.filter((inc) => {
      if (filters?.region && filters.region !== 'todas') {
        if (inc.region !== filters.region && inc.region !== 'nacional') {
          return false;
        }
      }
      if (filters?.mode && inc.category !== filters.mode) {
        return false;
      }
      if (filters?.severity && inc.severity !== filters.severity) {
        return false;
      }
      return true;
    });
  }

  async getRegions(): Promise<RegionInfo[]> {
    const incidents = await this.getIncidents();
    return REGIONS_META.map((meta) => ({
      ...meta,
      stationCount: STATIONS_CATALOG.filter((s) => s.region === meta.id).length,
      activeIncidents: incidents.filter(
        (i) => i.region === meta.id || i.region === 'nacional'
      ).length,
    }));
  }

  async getStations(filters?: {
    region?: RegionId;
    mode?: TransportCategory;
    q?: string;
  }): Promise<Station[]> {
    const incidents = await this.getIncidents();
    const query = filters?.q?.trim().toLowerCase();

    return STATIONS_CATALOG.filter((station) => {
      if (filters?.region && filters.region !== 'todas' && station.region !== filters.region) {
        return false;
      }
      if (filters?.mode && !station.modes.includes(filters.mode)) {
        return false;
      }
      if (query) {
        const haystack = [
          station.name,
          station.city,
          station.authority,
          station.region,
          ...station.lines,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    }).map((station) => ({
      ...station,
      activeIncidentCount: incidents.filter((inc) =>
        inc.affectedStationIds.includes(station.id)
      ).length,
    }));
  }

  async getStationDepartures(
    stationId: string,
    mode?: TransportCategory,
    now: Date = new Date()
  ): Promise<StationDeparturesResponse | null> {
    const station = STATIONS_CATALOG.find((s) => s.id === stationId);
    if (!station) {
      return null;
    }

    const templates = DEPARTURE_TEMPLATES.filter((t) => {
      if (t.stationId !== stationId) return false;
      if (mode && t.category !== mode) return false;
      return true;
    });

    const departures: Departure[] = [];
    for (const tpl of templates) {
      departures.push(...this.expandUpcomingDepartures(tpl, now, 3));
    }

    departures.sort(
      (a, b) => new Date(a.estimatedTime).getTime() - new Date(b.estimatedTime).getTime()
    );

    const allIncidents = await this.getIncidents({ region: station.region });
    const stationIncidents = allIncidents.filter(
      (inc) =>
        inc.affectedStationIds.includes(station.id) ||
        inc.affectedLines.some((line: string) => station.lines.includes(line))
    );

    const sources = new Set<string>();
    if (station.modes.includes('renfe')) {
      sources.add('Adif Vías / Renfe Horarios');
    }
    if (station.modes.includes('bus_intermunicipal')) {
      sources.add(`${station.authority} (Dársenas)`);
    }

    return {
      station: {
        ...station,
        activeIncidentCount: stationIncidents.length,
      },
      departures: departures.slice(0, 18),
      incidents: stationIncidents,
      updatedAt: now.toISOString(),
      dataSources: Array.from(sources),
    };
  }

  async getMapOverview(
    region: RegionId = 'todas',
    mode?: TransportCategory
  ): Promise<MapOverviewResponse> {
    const [stations, incidents] = await Promise.all([
      this.getStations({ region, mode }),
      this.getIncidents({ region, mode }),
    ]);

    const corridors = MAP_CORRIDORS.filter((corridor) => {
      if (mode && corridor.category !== mode) return false;
      if (region !== 'todas' && corridor.region !== region && corridor.region !== 'nacional') {
        return false;
      }
      return true;
    });

    return {
      region,
      center: REGION_CENTERS[region] ?? REGION_CENTERS.todas,
      stations,
      corridors,
      incidents,
      generatedAt: new Date().toISOString(),
    };
  }

  private expandUpcomingDepartures(
    tpl: DepartureTemplate,
    now: Date,
    count: number
  ): Departure[] {
    const results: Departure[] = [];
    const minuteOfDay = now.getHours() * 60 + now.getMinutes();
    const firstSlotOffset =
      (tpl.frequencyMinutes - ((minuteOfDay - tpl.offsetMinutes) % tpl.frequencyMinutes) +
        tpl.frequencyMinutes) %
        tpl.frequencyMinutes || tpl.frequencyMinutes;

    for (let i = 0; i < count; i++) {
      const minutesToScheduled = firstSlotOffset + i * tpl.frequencyMinutes;
      const delay = i === 0 ? (tpl.defaultDelayMinutes ?? 0) : 0;
      const minutesUntilDeparture = minutesToScheduled + delay;

      const scheduledDate = new Date(now.getTime() + minutesToScheduled * 60_000);
      const estimatedDate = new Date(now.getTime() + minutesUntilDeparture * 60_000);

      let status: DepartureStatus = 'on_time';
      if (delay > 0) {
        status = 'delayed';
      } else if (minutesUntilDeparture <= 5) {
        status = 'boarding';
      } else if (!tpl.platformConfirmed) {
        status = 'scheduled';
      }

      const labelPrefix = tpl.platformKind === 'via' ? 'Vía' : 'Dársena';

      results.push({
        id: `${tpl.stationId}-${tpl.lineCode}-${i}`,
        stationId: tpl.stationId,
        category: tpl.category,
        subtype: tpl.subtype,
        operator: tpl.operator,
        lineCode: tpl.lineCode,
        lineColor: tpl.lineColor,
        destination: tpl.destination,
        viaStops: tpl.viaStops,
        scheduledTime: scheduledDate.toISOString(),
        estimatedTime: estimatedDate.toISOString(),
        delayMinutes: delay,
        minutesUntilDeparture,
        status,
        platform: {
          kind: tpl.platformKind,
          code: tpl.platformCode,
          label: `${labelPrefix} ${tpl.platformCode}`,
          zone: tpl.platformZone,
          confirmed: tpl.platformConfirmed || i === 0,
        },
        source: tpl.category === 'renfe' ? 'adif_panel' : 'regional_schedule',
        trainOrBusNumber: tpl.trainOrBusNumber,
      });
    }

    return results;
  }
}
