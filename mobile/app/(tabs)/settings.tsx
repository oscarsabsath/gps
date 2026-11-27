import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ConnectorStatus } from '@transporte-es/shared';
import { apiClient, getStoredApiUrl, saveApiUrl } from '../../src/services/api';
import { COLORS } from '../../src/theme/colors';

export default function SettingsScreen() {
  const [apiUrl, setApiUrl] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [connectors, setConnectors] = useState<ConnectorStatus[]>([]);

  const checkHealth = async () => {
    try {
      const res = await apiClient.getHealth();
      setConnectors(res.connectors);
      setStatusMessage(`Conectado a ${res.service}`);
    } catch (err) {
      setConnectors([]);
      setStatusMessage(
        err instanceof Error ? err.message : 'No se pudo conectar con el backend'
      );
    }
  };

  useEffect(() => {
    getStoredApiUrl().then((url) => {
      setApiUrl(url);
      checkHealth();
    });
  }, []);

  const handleSave = async () => {
    await saveApiUrl(apiUrl);
    await checkHealth();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Conexión con Backend (Node.js)</Text>
        <Text style={styles.helperText}>
          Si usas Expo Go en tu celular físico, introduce la IP local de tu PC (por ejemplo:
          http://192.168.1.50:3001).
        </Text>

        <TextInput
          value={apiUrl}
          onChangeText={setApiUrl}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
          placeholder="http://192.168.1.50:3001"
        />

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Guardar y probar conexión</Text>
        </TouchableOpacity>

        {statusMessage ? (
          <Text style={styles.statusMsg}>{statusMessage}</Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Conectores de Datos de España</Text>
        {connectors.map((conn) => (
          <View key={conn.id} style={styles.connectorCard}>
            <View style={styles.connHeader}>
              <Text style={styles.connName}>{conn.name}</Text>
              <View
                style={[
                  styles.statusBadge,
                  conn.status === 'live'
                    ? { backgroundColor: COLORS.successSoft }
                    : conn.status === 'requires_api_key'
                    ? { backgroundColor: COLORS.warningSoft }
                    : { backgroundColor: COLORS.infoSoft },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    conn.status === 'live'
                      ? { color: COLORS.success }
                      : conn.status === 'requires_api_key'
                      ? { color: COLORS.warning }
                      : { color: COLORS.info },
                  ]}
                >
                  {conn.status.toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={styles.connScope}>{conn.scope}</Text>
            <Text style={styles.connDetails}>{conn.details}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 36 },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  helperText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6, lineHeight: 18 },
  input: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.bg,
  },
  saveBtn: {
    marginTop: 10,
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  statusMsg: { marginTop: 10, fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  connectorCard: {
    marginTop: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  connHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  connName: { flex: 1, fontSize: 14, fontWeight: '700', color: COLORS.text },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  connScope: { fontSize: 12, fontWeight: '600', color: COLORS.accent, marginTop: 4 },
  connDetails: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, lineHeight: 17 },
});
