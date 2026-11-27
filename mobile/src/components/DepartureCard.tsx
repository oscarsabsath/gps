import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Departure } from '@transporte-es/shared';
import { COLORS } from '../theme/colors';

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

interface DepartureCardProps {
  departure: Departure;
}

export const DepartureCard: React.FC<DepartureCardProps> = ({ departure }) => {
  const isRenfe = departure.category === 'renfe';
  const platformBg = isRenfe ? COLORS.renfeSoft : COLORS.busSoft;
  const platformText = isRenfe ? COLORS.renfe : COLORS.bus;

  const isDelayed = departure.delayMinutes > 0;
  const isBoarding = departure.status === 'boarding';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.lineBadge, { backgroundColor: departure.lineColor }]}>
          <Text style={styles.lineCode}>{departure.lineCode}</Text>
        </View>

        <View style={styles.destBlock}>
          <Text style={styles.destination} numberOfLines={1}>
            {departure.destination}
          </Text>
          <Text style={styles.operator} numberOfLines={1}>
            {departure.operator}
            {departure.trainOrBusNumber ? ` · ${departure.trainOrBusNumber}` : ''}
          </Text>
          {departure.viaStops && departure.viaStops.length > 0 ? (
            <Text style={styles.viaStops} numberOfLines={1}>
              Paradas: {departure.viaStops.join(' · ')}
            </Text>
          ) : null}
        </View>

        <View style={styles.timeBlock}>
          <Text style={styles.clock}>{formatTime(departure.estimatedTime)}</Text>
          <View
            style={[
              styles.countdownPill,
              isDelayed
                ? { backgroundColor: COLORS.warningSoft }
                : isBoarding
                ? { backgroundColor: COLORS.infoSoft }
                : { backgroundColor: COLORS.successSoft },
            ]}
          >
            <Text
              style={[
                styles.countdownText,
                isDelayed
                  ? { color: COLORS.warning }
                  : isBoarding
                  ? { color: COLORS.info }
                  : { color: COLORS.success },
              ]}
            >
              {isBoarding ? 'Embarcando' : `${departure.minutesUntilDeparture} min`}
            </Text>
          </View>
          {isDelayed ? (
            <Text style={styles.delayText}>
              +{departure.delayMinutes} min (prog. {formatTime(departure.scheduledTime)})
            </Text>
          ) : (
            <Text style={styles.onTimeText}>En hora</Text>
          )}
        </View>
      </View>

      <View style={styles.platformRow}>
        <View style={[styles.platformBadge, { backgroundColor: platformBg }]}>
          <Text style={[styles.platformLabel, { color: platformText }]}>
            {departure.platform.kind === 'via' ? '🚆 ' : '🚌 '}
            {departure.platform.label.toUpperCase()}
          </Text>
        </View>

        <View style={styles.zoneContainer}>
          {departure.platform.zone ? (
            <Text style={styles.zoneText} numberOfLines={1}>
              {departure.platform.zone}
            </Text>
          ) : null}
          <Text
            style={[
              styles.confirmedText,
              { color: departure.platform.confirmed ? COLORS.success : COLORS.warning },
            ]}
          >
            {departure.platform.confirmed ? '● Confirmada' : '○ Estimada'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  lineBadge: {
    minWidth: 52,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineCode: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  destBlock: {
    flex: 1,
  },
  destination: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  operator: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  viaStops: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  timeBlock: {
    alignItems: 'flex-end',
  },
  clock: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  countdownPill: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countdownText: {
    fontSize: 11,
    fontWeight: '700',
  },
  delayText: {
    fontSize: 10,
    color: COLORS.warning,
    marginTop: 3,
    fontWeight: '600',
  },
  onTimeText: {
    fontSize: 10,
    color: COLORS.success,
    marginTop: 3,
    fontWeight: '600',
  },
  platformRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  platformBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  platformLabel: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  zoneContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  zoneText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  confirmedText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
