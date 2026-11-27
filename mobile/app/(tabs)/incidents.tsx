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
import { Ionicons } from '@expo/vector-icons';
import { Incident, RegionId, TransportCategory } from '@transporte-es/shared';
import { FilterBar } from '../../src/components/FilterBar';
import { apiClient } from '../../src/services/api';
import { COLORS } from '../../src/theme/colors';

function severityStyle(severity: Incident['severity']) {
  if (severity === 'critical') {
    return { bg: COLORS.dangerSoft, fg: COLORS.danger, label: 'CRÍTICA' };
  }
  if (severity === 'moderate') {
    return { bg: COLORS.warningSoft, fg: COLORS.warning, label: 'MODERADA' };
  }
  return { bg: COLORS.infoSoft, fg: COLORS.info, label: 'AVISO' };
}

export default function IncidentsScreen() {
  const [region, setRegion] = useState<RegionId>('todas');
  const [mode, setMode] = useState<TransportCategory | undefined>(undefined);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadIncidents = useCallback(
    async (force = false) => {
      try {
        if (force) {
          await apiClient.refreshIncidents();
        }
        const res = await apiClient.getIncidents({ region, mode });
        setIncidents(res.incidents);
        setUpdatedAt(res.updatedAt);
      } catch {
        setIncidents([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [region, mode]
  );

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const renderIncident = ({ item }: { item: Incident }) => {
    const sev = severityStyle(item.severity);
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.sevBadge, { backgroundColor: sev.bg }]}>
            <Text style={[styles.sevText, { color: sev.fg }]}>{sev.label}</Text>
          </View>
          <Text style={styles.operatorText}>{item.operator}</Text>
        </View>

        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.desc}>{item.description}</Text>

        <View style={styles.linesRow}>
          {item.affectedLines.map((line) => (
            <View key={line} style={styles.lineTag}>
              <Text style={styles.lineTagText}>{line}</Text>
            </View>
          ))}
        </View>

        {item.alternativeService ? (
          <View style={styles.altBox}>
            <Ionicons name="swap-horizontal" size={14} color={COLORS.accent} />
            <Text style={styles.altText}>Alternativa: {item.alternativeService}</Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FilterBar
        selectedRegion={region}
        onSelectRegion={setRegion}
        selectedMode={mode}
        onSelectMode={setMode}
      />

      <View style={styles.subHeader}>
        <Text style={styles.updatedText}>
          {updatedAt
            ? `Actualizado: ${new Date(updatedAt).toLocaleTimeString('es-ES')}`
            : 'Cargando avisos...'}
        </Text>
        <TouchableOpacity
          style={styles.syncBtn}
          onPress={() => {
            setRefreshing(true);
            loadIncidents(true);
          }}
        >
          <Ionicons name="refresh" size={14} color={COLORS.accent} />
          <Text style={styles.syncText}>Sincronizar GTFS-RT</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : (
        <FlatList
          data={incidents}
          keyExtractor={(item) => item.id}
          renderItem={renderIncident}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadIncidents(true);
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="checkmark-circle-outline" size={44} color={COLORS.success} />
              <Text style={styles.emptyText}>
                Sin incidencias activas para el filtro seleccionado.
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
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: COLORS.surfaceAlt,
  },
  updatedText: { fontSize: 12, color: COLORS.textSecondary },
  syncBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  syncText: { fontSize: 12, fontWeight: '700', color: COLORS.accent },
  listContent: { padding: 12, paddingBottom: 28 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sevBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  sevText: { fontSize: 11, fontWeight: '800' },
  operatorText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  desc: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, lineHeight: 19 },
  linesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  lineTag: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  lineTagText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  altBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.infoSoft,
    padding: 8,
    borderRadius: 8,
  },
  altText: { flex: 1, fontSize: 12, color: COLORS.text, fontWeight: '500' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyText: { marginTop: 10, color: COLORS.textSecondary, fontSize: 14, textAlign: 'center' },
});
