import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { COLORS } from '../../theme/colors';

export function TopBar({
  title,
  badge,
  rightText,
  onRightPress,
}: {
  title: string;
  badge?: string;
  rightText?: string;
  onRightPress?: () => void;
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.leftRow}>
        <View>
          <View style={styles.brandRow}>
            <Text style={styles.brandTitle}>{title}</Text>
            {badge ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{badge}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      {rightText && onRightPress ? (
        <TouchableOpacity onPress={onRightPress} style={styles.rightBtn}>
          <Text style={styles.rightText}>{rightText}</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: 48 }} />
      )}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function BottomNav<T extends string>({
  tabs,
  active,
  onSelect,
}: {
  tabs: T[];
  active: T;
  onSelect: (tab: T) => void;
}) {
  return (
    <View style={styles.bottomNav}>
      {tabs.map((t) => (
        <TouchableOpacity key={t} onPress={() => onSelect(t)} style={styles.navItem}>
          <Text style={[styles.navText, active === t && styles.navTextActive]}>{t}</Text>
          {active === t ? <View style={styles.activeDot} /> : <View style={styles.dotPlaceholder} />}
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 40,
    paddingBottom: 14,
    backgroundColor: COLORS.goldSoft,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  leftRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandTitle: { fontSize: 22, fontWeight: '800', color: COLORS.navy },
  badge: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: COLORS.indigo },
  rightBtn: { paddingVertical: 6, paddingLeft: 8 },
  rightText: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: COLORS.goldSoft,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    paddingBottom: 20,
    minHeight: 78,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: 12, color: COLORS.muted, fontWeight: '600' },
  navTextActive: { color: COLORS.navy, fontWeight: '800' },
  activeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.gold, marginTop: 5 },
  dotPlaceholder: { width: 5, height: 5, marginTop: 5 },
});
