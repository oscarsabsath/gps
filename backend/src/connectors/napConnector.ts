import type { ConnectorStatus } from '@transporte-es/shared';

/**
 * Conector preparado para el Punto de Acceso Nacional de Transporte de España (NAP)
 * https://nap.transportes.gob.es/
 *
 * Permite descargar catálogos GTFS y feeds GTFS-RT de consorcios autonómicos y operadores
 * de autobús intermunicipal de toda España al configurar NAP_API_KEY en .env.
 */
export class NapSpainConnector {
  private readonly apiKey?: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey?.trim() || undefined;
  }

  getStatus(): ConnectorStatus {
    if (!this.apiKey) {
      return {
        id: 'nap-mitma',
        name: 'NAP Ministerio de Transportes (GTFS España)',
        scope: 'Autobuses intermunicipales y consorcios (todas las CCAA)',
        status: 'requires_api_key',
        details:
          'Añade NAP_API_KEY en .env (registro gratuito en nap.transportes.gob.es) para sincronizar ficheros GTFS oficiales adicionales.',
      };
    }

    return {
      id: 'nap-mitma',
      name: 'NAP Ministerio de Transportes (GTFS España)',
      scope: 'Autobuses intermunicipales y consorcios (todas las CCAA)',
      status: 'configured',
      details: 'Clave NAP configurada y lista para sincronización de conjuntos GTFS/GTFS-RT.',
    };
  }
}
