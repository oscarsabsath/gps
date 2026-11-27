import React, { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { MapCorridor, Station } from '@transporte-es/shared';
import { COLORS } from '../theme/colors';

interface SpainTransportMapProps {
  center: { lat: number; lng: number; zoom: number };
  stations: Station[];
  corridors: MapCorridor[];
  selectedStationId?: string;
  onSelectStation: (station: Station) => void;
}

function buildMapLibreHtml(
  center: { lat: number; lng: number; zoom: number },
  stations: Station[],
  corridors: MapCorridor[],
  selectedStationId?: string
): string {
  const payload = JSON.stringify({ center, stations, corridors, selectedStationId });

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
    .station-pin {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      border-radius: 9999px;
      color: #fff;
      font-weight: 700;
      font-size: 13px;
      border: 2.5px solid #fff;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.35);
      cursor: pointer;
      position: relative;
      transition: transform 0.15s ease;
    }
    .station-pin.selected {
      transform: scale(1.25);
      box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.35);
    }
    .incident-dot {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 11px;
      height: 11px;
      border-radius: 9999px;
      background: #DC2626;
      border: 2px solid #fff;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const DATA = ${payload};

    const osmStyle = {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors'
        }
      },
      layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }]
    };

    const map = new maplibregl.Map({
      container: 'map',
      style: osmStyle,
      center: [DATA.center.lng, DATA.center.lat],
      zoom: DATA.center.zoom
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    function emitSelect(stationId) {
      const msg = JSON.stringify({ type: 'SELECT_STATION', stationId });
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent) {
        window.parent.postMessage(msg, '*');
      }
    }

    map.on('load', () => {
      const features = DATA.corridors.map((c) => ({
        type: 'Feature',
        properties: { color: c.color, name: c.name },
        geometry: { type: 'LineString', coordinates: c.coordinates }
      }));

      map.addSource('corridors', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features }
      });

      map.addLayer({
        id: 'corridors-line',
        type: 'line',
        source: 'corridors',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 3.5,
          'line-opacity': 0.72
        }
      });

      DATA.stations.forEach((st) => {
        const isIntermodal = st.modes.includes('renfe') && st.modes.includes('bus_intermunicipal');
        const isRenfe = st.modes.includes('renfe');
        const bg = isIntermodal ? '#B45309' : isRenfe ? '#7B1E6B' : '#15803D';
        const glyph = isIntermodal ? '⚡' : isRenfe ? 'R' : 'B';

        const el = document.createElement('div');
        el.className = 'station-pin' + (DATA.selectedStationId === st.id ? ' selected' : '');
        el.style.background = bg;
        el.title = st.name;
        el.textContent = glyph;

        if (st.activeIncidentCount && st.activeIncidentCount > 0) {
          const dot = document.createElement('span');
          dot.className = 'incident-dot';
          el.appendChild(dot);
        }

        el.addEventListener('click', (e) => {
          e.stopPropagation();
          emitSelect(st.id);
        });

        new maplibregl.Marker({ element: el })
          .setLngLat([st.coordinates.lng, st.coordinates.lat])
          .addTo(map);
      });
    });
  </script>
</body>
</html>`;
}

export const SpainTransportMap: React.FC<SpainTransportMapProps> = ({
  center,
  stations,
  corridors,
  selectedStationId,
  onSelectStation,
}) => {
  const html = useMemo(
    () => buildMapLibreHtml(center, stations, corridors, selectedStationId),
    [center, stations, corridors, selectedStationId]
  );

  const handlePayload = (raw: string) => {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.type === 'SELECT_STATION') {
        const found = stations.find((s) => s.id === parsed.stationId);
        if (found) onSelectStation(found);
      }
    } catch {
      // ignore non-JSON messages
    }
  };

  if (Platform.OS === 'web') {
    React.useEffect(() => {
      const listener = (event: MessageEvent) => {
        if (typeof event.data === 'string') {
          handlePayload(event.data);
        }
      };
      window.addEventListener('message', listener);
      return () => window.removeEventListener('message', listener);
    }, [stations]);

    return (
      <View style={styles.container}>
        <iframe
          title="Mapa Transporte España MapLibre"
          srcDoc={html}
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(event: WebViewMessageEvent) => handlePayload(event.nativeEvent.data)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
  },
  webview: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
  },
});
