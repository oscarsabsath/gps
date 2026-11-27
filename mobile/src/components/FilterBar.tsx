import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RegionId, TransportCategory } from '@transporte-es/shared';
import { COLORS } from '../theme/colors';

export const REGION_OPTIONS: Array<{ id: RegionId; label: string }> = [
  { id: 'todas', label: 'Toda España' },
  { id: 'madrid', label: 'Madrid' },
  { id: 'cataluna', label: 'Cataluña' },
  { id: 'andalucia', label: 'Andalucía' },
  { id: 'valencia', label: 'Valencia' },
  { id: 'pais_vasco', label: 'País Vasco' },
  { id: 'aragon', label: 'Aragón' },
  { id: 'galicia', label: 'Galicia' },
  { id: 'castilla_leon', label: 'Castilla y León' },
  { id: 'asturias', label: 'Asturias' },
];

interface FilterBarProps {
  selectedRegion: RegionId;
  onSelectRegion: (region: RegionId) => void;
  selectedMode?: TransportCategory;
  onSelectMode: (mode?: TransportCategory) => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  selectedRegion,
  onSelectRegion,
  selectedMode,
  onSelectMode,
}) => {
  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {REGION_OPTIONS.map((opt) => {
          const active = selectedRegion === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              onPress={() => onSelectRegion(opt.id)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.modeRow}>
        <TouchableOpacity
          onPress={() => onSelectMode(undefined)}
          style={[styles.modeBtn, !selectedMode && styles.modeBtnActive]}
        >
          <Text style={[styles.modeText, !selectedMode && styles.modeTextActive]}>
            Todos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onSelectMode('renfe')}
          style={[
            styles.modeBtn,
            selectedMode === 'renfe' && { backgroundColor: COLORS.renfe, borderColor: COLORS.renfe },
          ]}
        >
          <Text
            style={[
              styles.modeText,
              selectedMode === 'renfe' && styles.modeTextActive,
            ]}
          >
            🚆 Renfe (Vías)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onSelectMode('bus_intermunicipal')}
          style={[
            styles.modeBtn,
            selectedMode === 'bus_intermunicipal' && {
              backgroundColor: COLORS.bus,
              borderColor: COLORS.bus,
            },
          ]}
        >
          <Text
            style={[
              styles.modeText,
              selectedMode === 'bus_intermunicipal' && styles.modeTextActive,
            ]}
          >
            🚌 Buses (Dársenas)
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: 10,
  },
  row: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  modeRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginTop: 8,
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  modeBtnActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: '#FFFFFF',
  },
});
