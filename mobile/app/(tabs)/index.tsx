import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  MapOverviewResponse,
  RegionId,
  Station,
  TransportCategory,
} from '@transporte-es/shared';
import { FilterBar } from '../../src/components/FilterBar';
import { SpainTransportMap } from '../../src/components/SpainTransportMap';
import { apiClient } from '../../src/services/api';
import { COLORS } from '../../src/theme/colors';

export default function MapScreen() {
  const router = useRouter();
  const [region, setRegion] = useState<RegionId>('todas');
  const [mode, setMode] = useState<TransportCategory | undefined>(undefined);
  const [data, setData] = useState<MapOverviewResponse | null>(null);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getMapOverview({ region, mode });
      setData(res);
      if (selectedStation && !res.stations.some((s) => s.id === selectedStation.id)) {
        setSelectedStation(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el mapa');
    } finally {
      setLoading(false);
    }
  }, [region, mode]);

  useEffect(() => {
    loadMap();
  }, [loadMap]);

  return (
    <View style={styles.container}>
      <FilterBar
        selectedRegion={region}
        onSelectRegion={(r) => {
          setRegion(r);
          setSelectedStation(null);
        }}
        selectedMode={mode}
        onSelectMode={(m) => {
          setMode(m);
          setSelectedStation(null);
        }}
      />

      <View style={styles.mapContainer}>
        {loading && !data ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.accent} />
            <Text style={styles.statusText}>Cargando mapa OpenStreetMap / MapLibre...</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Ionicons name="cloud-offline-outline" size={40} color={COLORS.danger} />
            <Text style={styles.errorTitle}>Sin conexión con el backend</Text>
            <Text style={styles.errorBody}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={loadMap}>
              <Text style={styles.retryText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : data ? (
          <>
            <SpainTransportMap
              center={data.center}
              stations={data.stations}
              corridors={data.corridors}
              selectedStationId={selectedStation?.id}
              onSelectStation={(st) => setSelectedStation(st)}
            />

            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: COLORS.renfe }]} />
                <Text style={styles.legendText}>Renfe (Vías)</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: COLORS.bus }]} />
                <Text style={styles.legendText}>Bus (Dársenas)</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: COLORS.intermodal }]} />
                <Text style={styles.legendText}>Intermodal</Text>
              </View>
            </View>
          </>
        ) : null}

        {selectedStation ? (
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetCity}>
                  {selectedStation.city} · {selectedStation.authority}
                </Text>
                <Text style={styles.sheetTitle}>{selectedStation.name}</Text>
                <Text style={styles.sheetPlatforms}>{selectedStation.platformSummary}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedStation(null)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.linesRow}>
              {selectedStation.lines.slice(0, 6).map((line) => (
                <View key={line} style={styles.lineChip}>
                  <Text style={styles.lineChipText}>{line}</Text>
                </View>
              ))}
            </View>

            {selectedStation.activeIncidentCount ? (
              <View style={styles.incBanner}>
                <Ionicons name="warning" size={14} color={COLORS.danger} />
                <Text style={styles.incBannerText}>
                  {selectedStation.activeIncidentCount} incidencia(s) activa(s) en esta estación
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.ctaBtn}
              onPress={() =>
                router.push({
                  pathname: '/station/[id]',
                  params: { id: selectedStation.id },
                })
              }
            >
              <Text style={styles.ctaText}>Ver horarios, vías y dársenas</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  mapContainer: { flex: 1, position: 'relative' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  statusText: { marginTop: 12, color: COLORS.textSecondary, fontSize: 14 },
  errorTitle: { marginTop: 10, fontSize: 16, fontWeight: '700', color: COLORS.text },
  errorBody: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 14,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  legend: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 999 },
  legendText: { fontSize: 11, fontWeight: '600', color: COLORS.text },
  sheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 8,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  sheetCity: { fontSize: 11, fontWeight: '700', color: COLORS.accent, textTransform: 'uppercase' },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  sheetPlatforms: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  closeBtn: { padding: 4 },
  linesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  lineChip: {
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  lineChipText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  incBanner: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  incBannerText: { fontSize: 12, fontWeight: '600', color: COLORS.danger },
  ctaBtn: {
    marginTop: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
