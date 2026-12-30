import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export interface EarningsSummaryCardProps {
  totalEarnings: number;
  consultationCount: number;
  rangeLabel?: string;
}

/**
 * Modular earnings summary card extracted from AstrologerNavigator.
 */
export const EarningsSummaryCard: React.FC<EarningsSummaryCardProps> = ({
  totalEarnings,
  consultationCount,
  rangeLabel = 'Last 30 days',
}) => (
  <View style={styles.card}>
    <Text style={styles.range}>{rangeLabel}</Text>
    <Text style={styles.amount}>Rs {totalEarnings.toFixed(2)}</Text>
    <Text style={styles.meta}>{consultationCount} completed consultations</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  range: { fontSize: 12, color: '#065F46', fontWeight: '600' },
  amount: { fontSize: 22, color: '#064E3B', fontWeight: '800', marginTop: 4 },
  meta: { fontSize: 12, color: '#047857', marginTop: 2 },
});
