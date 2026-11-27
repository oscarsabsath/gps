import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StationDeparturesResponse, TransportCategory } from '@transporte-es/shared';
import { DepartureCard } from '../../src/components/DepartureCard';
import {
  apiClient,
  getFavoriteStationIds,
  toggleFavoriteStationId,
} from '../../src/services/api';
import { COLORS } from '../../src/theme/colors';

export default function StationBoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [modeFilter, setModeFilter] = useState<TransportCategory | undefined>(undefined);
  const [board, setBoard] = useState<StationDeparturesResponse | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBoard = useCallback(async () => {
    if (!id) return;
    try {
      const [res, favs] = await Promise.all([
        apiClient.getStationDepartures(id, modeFilter),
        getFavoriteStationIds(),
      ]);
      setBoard(res);
      setIsFavorite(favs.includes(id));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, modeFilter]);

  useEffect(() => {
    loadBoard();
    const timer = setInterval(loadBoard, 30_000);
    return () => clearInterval(timer);
  }, [loadBoard]);

  const handleFavorite = async () => {
    if (!id) return;
    const next = await toggleFavoriteStationId(id);
    setIsFavorite(next.includes(id));
  };

  const isIntermodal =
    board?.station.modes.includes('renfe') &&
    board?.station.modes.includes('bus_intermunicipal');

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: board?.station.city ? `Salidas · ${board.station.city}` : 'Panel de Salidas',
          headerRight: () => (
            <TouchableOpacity onPress={handleFavorite} hitSlop={10}>
              <Ionicons
                name={isFavorite ? 'star' : 'star-outline'}
                size={22}
                color={isFavorite ? '#EAB308' : COLORS.text}
              />
            </TouchableOpacity>
          ),
        }}
      />

      {loading && !board ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : !board ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No se encontró la estación solicitada.</Text>
        </View>
      ) : (
        <FlatList
          data={board.departures}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <DepartureCard departure={item} />}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadBoard();
              }}
            />
          }
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <Text style={styles.stationTitle}>{board.station.name}</Text>
              <Text style={styles.stationSub}>
                {board.station.authority}
                {board.station.address ? ` · ${board.station.address}` : ''}
              </Text>
              <Text style={styles.summaryText}>{board.station.platformSummary}</Text>

              {isIntermodal ? (
                <View style={styles.modeTabs}>
                  <TouchableOpacity
                    style={[styles.tab, !modeFilter && styles.tabActive]}
                    onPress={() => setModeFilter(undefined)}
                  >
                    <Text style={[styles.tabText, !modeFilter && styles.tabTextActive]}>
                      Todos
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.tab,
                      modeFilter === 'renfe' && { backgroundColor: COLORS.renfe },
                    ]}
                    onPress={() => setModeFilter('renfe')}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        modeFilter === 'renfe' && styles.tabTextActive,
                      ]}
                    >
                      🚆 Vías Renfe
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.tab,
                      modeFilter === 'bus_intermunicipal' && { backgroundColor: COLORS.bus },
                    ]}
                    onPress={() => setModeFilter('bus_intermunicipal')}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        modeFilter === 'bus_intermunicipal' && styles.tabTextActive,
                      ]}
                    >
                      🚌 Dársenas Bus
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {board.incidents.length > 0 ? (
                <View style={styles.incidentCard}>
                  <Text style={styles.incidentHeader}>
                    ⚠ {board.incidents.length} incidencia(s) activa(s)
                  </Text>
                  {board.incidents.map((inc) => (
                    <Text key={inc.id} style={styles.incidentItem}>
                      • {inc.title}
                    </Text>
                  ))}
                </View>
              ) : null}

              <Text style={styles.metaText}>
                Fuentes: {board.dataSources.join(' · ')} · Actualizado{' '}
                {new Date(board.updatedAt).toLocaleTimeString('es-ES')}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No hay salidas próximas registradas.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  listContent: { padding: 12, paddingBottom: 30 },
  headerBlock: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stationTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  stationSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  summaryText: { fontSize: 13, fontWeight: '600', color: COLORS.accent, marginTop: 6 },
  modeTabs: { flexDirection: 'row', gap: 8, marginTop: 12 },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: '#FFFFFF' },
  incidentCard: {
    marginTop: 12,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 10,
    padding: 10,
  },
  incidentHeader: { fontSize: 12, fontWeight: '800', color: COLORS.danger },
  incidentItem: { fontSize: 12, color: COLORS.text, marginTop: 4 },
  metaText: { fontSize: 11, color: COLORS.textMuted, marginTop: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  emptyText: { color: COLORS.textSecondary, fontSize: 14 },
});
