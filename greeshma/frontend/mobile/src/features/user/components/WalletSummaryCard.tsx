import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export interface WalletSummaryCardProps {
  balance: number;
  onRechargePress: () => void;
}

/**
 * Modular wallet balance summary card extracted from UserNavigator.
 */
export const WalletSummaryCard: React.FC<WalletSummaryCardProps> = ({ balance, onRechargePress }) => (
  <View style={styles.card}>
    <View>
      <Text style={styles.label}>Available Balance</Text>
      <Text style={styles.amount}>Rs {balance.toFixed(2)}</Text>
    </View>
    <TouchableOpacity style={styles.btn} onPress={onRechargePress}>
      <Text style={styles.btnText}>+ Recharge</Text>
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  label: { fontSize: 12, color: '#92400E', fontWeight: '600' },
  amount: { fontSize: 20, color: '#78350F', fontWeight: '800', marginTop: 2 },
  btn: { backgroundColor: '#D97706', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
