export type RegionId =
  | 'todas'
  | 'madrid'
  | 'cataluna'
  | 'andalucia'
  | 'valencia'
  | 'pais_vasco'
  | 'aragon'
  | 'galicia'
  | 'castilla_leon'
  | 'asturias';

export type TransportCategory = 'renfe' | 'bus_intermunicipal';

export type TransportSubtype =
  | 'renfe_cercanias'
  | 'renfe_rodalies'
  | 'renfe_media_distancia'
  | 'renfe_ave'
  | 'renfe_avlo'
  | 'renfe_alvia'
  | 'renfe_intercity'
  | 'bus_interurbano'
  | 'bus_largo_recorrido';

export type DepartureStatus =
  | 'on_time'
  | 'delayed'
  | 'boarding'
  | 'cancelled'
  | 'scheduled';

export type IncidentSeverity = 'critical' | 'moderate' | 'info';

export interface RegionInfo {
  id: Exclude<RegionId, 'todas'>;
  name: string;
  authority: string;
  center: { lat: number; lng: number; zoom: number };
  stationCount: number;
  activeIncidents: number;
}

export interface PlatformDetail {
  /** 'via' para Renfe/Adif, 'darsena' para buses intermunicipales */
  kind: 'via' | 'darsena';
  /** Número o código visible, ej: "4", "7B", "14" */
  code: string;
  /** Etiqueta completa ej: "Vía 4" o "Dársena 14" */
  label: string;
  /** Zona extra, ej: "Nivel -1 · Isla 2", "Andén Norte", "Planta -2" */
  zone?: string;
  /** Si la vía/dársena está confirmada en tiempo real o es habitual/estimada */
  confirmed: boolean;
}

export interface Station {
  id: string;
  name: string;
  city: string;
  region: Exclude<RegionId, 'todas'>;
  authority: string;
  /** Modos disponibles en esta estación o intercambiador */
  modes: TransportCategory[];
  coordinates: {
    lat: number;
    lng: number;
  };
  address?: string;
  /** Código Adif si es estación ferroviaria */
  adifCode?: string;
  /** Código de consorcio / GTFS si es estación o intercambiador de bus */
  busHubCode?: string;
  /** Resumen de líneas principales */
  lines: string[];
  /** Total de vías o dársenas para vista rápida */
  platformSummary: string;
  activeIncidentCount?: number;
}

export interface Departure {
  id: string;
  stationId: string;
  category: TransportCategory;
  subtype: TransportSubtype;
  operator: string;
  lineCode: string;
  lineColor: string;
  destination: string;
  viaStops?: string[];
  /** ISO string de hora programada */
  scheduledTime: string;
  /** ISO string de hora estimada real */
  estimatedTime: string;
  /** Minutos de retraso (0 = en hora) */
  delayMinutes: number;
  /** Minutos restantes hasta salida */
  minutesUntilDeparture: number;
  status: DepartureStatus;
  platform: PlatformDetail;
  source: 'gtfs_rt_live' | 'adif_panel' | 'regional_schedule';
  trainOrBusNumber?: string;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  region: Exclude<RegionId, 'todas'> | 'nacional';
  category: TransportCategory;
  operator: string;
  affectedLines: string[];
  affectedStationIds: string[];
  severity: IncidentSeverity;
  alternativeService?: string;
  updatedAt: string;
  source: 'renfe_gtfs_rt' | 'adif_avisos' | 'consorcio_regional';
}

export interface MapCorridor {
  id: string;
  name: string;
  category: TransportCategory;
  region: Exclude<RegionId, 'todas'> | 'nacional';
  color: string;
  coordinates: [number, number][]; // [lng, lat]
}

export interface MapOverviewResponse {
  region: RegionId;
  center: { lat: number; lng: number; zoom: number };
  stations: Station[];
  corridors: MapCorridor[];
  incidents: Incident[];
  generatedAt: string;
}

export interface StationDeparturesResponse {
  station: Station;
  departures: Departure[];
  incidents: Incident[];
  updatedAt: string;
  dataSources: string[];
}

export interface ConnectorStatus {
  id: string;
  name: string;
  scope: string;
  status: 'live' | 'hybrid' | 'configured' | 'requires_api_key';
  lastSyncAt?: string;
  details: string;
}

export interface HealthResponse {
  ok: boolean;
  service: string;
  timestamp: string;
  connectors: ConnectorStatus[];
}
