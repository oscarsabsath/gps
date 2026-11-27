import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { RegionId, Station, TransportCategory } from '@transporte-es/shared';
import { FilterBar } from '../../src/components/FilterBar';
import {
  apiClient,
  getFavoriteStationIds,
  toggleFavoriteStationId,
} from '../../src/services/api';
import { COLORS } from '../../src/theme/colors';

export default function DeparturesListScreen() {
  const router = useRouter();
  const [region, setRegion] = useState<RegionId>('todas');
  const [mode, setMode] = useState<TransportCategory | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [stations, setStations] = useState<Station[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStations = useCallback(async () => {
    try {
      const [res, favs] = await Promise.all([
        apiClient.getStations({ region, mode, q: query }),
        getFavoriteStationIds(),
      ]);
      const sorted = [...res.stations].sort((a, b) => {
        const aFav = favs.includes(a.id) ? 1 : 0;
        const bFav = favs.includes(b.id) ? 1 : 0;
        return bFav - aFav;
      });
      setStations(sorted);
      setFavorites(favs);
    } catch {
      setStations([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [region, mode, query]);

  useEffect(() => {
    loadStations();
  }, [loadStations]);

  const handleToggleFavorite = async (id: string) => {
    const updated = await toggleFavoriteStationId(id);
    setFavorites(updated);
  };

  const renderStation = ({ item }: { item: Station }) => {
    const isFav = favorites.includes(item.id);
    const hasRenfe = item.modes.includes('renfe');
    const hasBus = item.modes.includes('bus_intermunicipal');

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() =>
          router.push({ pathname: '/station/[id]', params: { id: item.id } })
        }
      >
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cityLabel}>
              {item.city} · {item.authority}
            </Text>
            <Text style={styles.stationName}>{item.name}</Text>
          </View>
          <TouchableOpacity
            onPress={() => handleToggleFavorite(item.id)}
            hitSlop={10}
          >
            <Ionicons
              name={isFav ? 'star' : 'star-outline'}
              size={22}
              color={isFav ? '#EAB308' : COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.platformSummary}>{item.platformSummary}</Text>

        <View style={styles.badgesRow}>
          {hasRenfe ? (
            <View style={[styles.modePill, { backgroundColor: COLORS.renfeSoft }]}>
              <Text style={[styles.modePillText, { color: COLORS.renfe }]}>
                🚆 Vías Renfe
              </Text>
            </View>
          ) : null}
          {hasBus ? (
            <View style={[styles.modePill, { backgroundColor: COLORS.busSoft }]}>
              <Text style={[styles.modePillText, { color: COLORS.bus }]}>
                🚌 Dársenas Bus
              </Text>
            </View>
          ) : null}
          {item.activeIncidentCount ? (
            <View style={[styles.modePill, { backgroundColor: COLORS.dangerSoft }]}>
              <Text style={[styles.modePillText, { color: COLORS.danger }]}>
                ⚠ {item.activeIncidentCount} incidencia(s)
              </Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar estación, ciudad, línea (Atocha, Moncloa, AVE, 657...)"
          placeholderTextColor={COLORS.textMuted}
          style={styles.searchInput}
          clearButtonMode="while-editing"
        />
      </View>

      <FilterBar
        selectedRegion={region}
        onSelectRegion={setRegion}
        selectedMode={mode}
        onSelectMode={setMode}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : (
        <FlatList
          data={stations}
          keyExtractor={(item) => item.id}
          renderItem={renderStation}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadStations();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>
                No se encontraron estaciones o intercambiadores para este filtro.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  listContent: { padding: 12, paddingBottom: 28 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cityLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accent,
    textTransform: 'uppercase',
  },
  stationName: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  platformSummary: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  modePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  modePillText: { fontSize: 11, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  emptyText: { color: COLORS.textSecondary, textAlign: 'center', fontSize: 14 },
});
