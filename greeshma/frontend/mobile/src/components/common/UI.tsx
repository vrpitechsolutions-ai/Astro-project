import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../../theme/colors';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<string, { active: IoniconName; inactive: IoniconName }> = {
  Home: { active: 'home', inactive: 'home-outline' },
  Consult: { active: 'chatbubbles', inactive: 'chatbubbles-outline' },
  Kundali: { active: 'planet', inactive: 'planet-outline' },
  History: { active: 'time', inactive: 'time-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
  Calls: { active: 'call', inactive: 'call-outline' },
  Earnings: { active: 'wallet', inactive: 'wallet-outline' },
};

export function TopBar({
  title,
  badge,
  rightText,
  onRightPress,
  onBackPress,
  dark,
}: {
  title: string;
  badge?: string;
  rightText?: string;
  onRightPress?: () => void;
  onBackPress?: () => void;
  dark?: boolean;
}) {
  const isWalletCombo = Boolean(badge?.startsWith('Rs') && rightText === 'Wallet' && onRightPress);
  const formattedBalance = badge ? badge.replace(/^Rs\s*/i, '₹') : '';

  return (
    <View style={[styles.topBar, dark && styles.topBarDark]}>
      <View style={styles.leftRow}>
        {onBackPress ? (
          <TouchableOpacity
            onPress={onBackPress}
            style={[styles.backBtn, dark && styles.backBtnDark]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.75}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="chevron-back" size={20} color={dark ? COLORS.white : COLORS.obsidian} />
          </TouchableOpacity>
        ) : (
          <View style={styles.logoMark}>
            <Image
              source={require('../../../assets/icon.png')}
              style={styles.logoImage}
              resizeMode="cover"
              accessibilityLabel="AstroConnect logo"
            />
          </View>
        )}
        <View style={styles.brandRow}>
          <Text style={[styles.brandTitle, dark && styles.brandTitleDark]} numberOfLines={1}>
            {title === 'AstroConnect' ? (
              <>
                <Text style={styles.brandAstro}>Astro</Text>
                <Text style={styles.brandConnect}>Connect</Text>
              </>
            ) : title}
          </Text>
          {badge && !isWalletCombo ? (
            <View style={[styles.badge, dark && styles.badgeDark]}>
              {badge.startsWith('Rs') ? (
                <Ionicons name="wallet-outline" size={11} color={COLORS.primaryDark} style={{ marginRight: 3 }} />
              ) : (
                <Ionicons name="shield-checkmark" size={11} color={COLORS.primaryDark} style={{ marginRight: 3 }} />
              )}
              <Text style={styles.badgeText}>{badge.startsWith('Rs') ? formattedBalance : badge}</Text>
            </View>
          ) : null}
        </View>
      </View>
      {isWalletCombo ? (
        <TouchableOpacity
          onPress={onRightPress}
          style={styles.walletPill}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel={`Wallet balance ${formattedBalance}`}
        >
          <View style={styles.walletIconCircle}>
            <Ionicons name="wallet" size={13} color={COLORS.primary} />
          </View>
          <Text style={styles.walletPillText}>{formattedBalance}</Text>
          <View style={styles.walletPlusCircle}>
            <Ionicons name="add" size={13} color={COLORS.white} />
          </View>
        </TouchableOpacity>
      ) : rightText && onRightPress ? (
        <TouchableOpacity
          onPress={onRightPress}
          style={[styles.rightBtn, dark && styles.rightBtnDark]}
          activeOpacity={0.8}
          accessibilityRole="button"
        >
          <Text style={[styles.rightText, dark && styles.rightTextDark]}>{rightText}</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: 12 }} />
      )}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function IconBadge({
  name,
  color = COLORS.primary,
  bg = COLORS.goldSoft,
  size = 38,
  iconSize = 18,
}: {
  name: IoniconName;
  color?: string;
  bg?: string;
  size?: number;
  iconSize?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
      }}
    >
      <Ionicons name={name} size={iconSize} color={color} />
    </View>
  );
}

export function BottomNav<T extends string>({
  tabs,
  labels,
  active,
  onSelect,
}: {
  tabs: T[];
  labels?: Partial<Record<T, string>>;
  active: T;
  onSelect: (tab: T) => void;
}) {
  return (
    <View style={styles.bottomNav}>
      {tabs.map((t) => {
        const isActive = active === t;
        const iconPair = TAB_ICONS[t] || { active: 'ellipse', inactive: 'ellipse-outline' };
        return (
          <TouchableOpacity
            key={t}
            onPress={() => onSelect(t)}
            style={styles.navItem}
            activeOpacity={0.75}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <View style={[styles.navIconWrap, isActive && styles.navIconWrapActive]}>
              <Ionicons
                name={isActive ? iconPair.active : iconPair.inactive}
                size={20}
                color={isActive ? COLORS.primary : COLORS.muted}
              />
            </View>
            <Text style={[styles.navText, isActive && styles.navTextActive]} numberOfLines={1}>
              {labels?.[t] ?? t}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    ...SHADOWS.card,
    zIndex: 10,
  },
  topBarDark: {
    backgroundColor: COLORS.obsidian,
    borderBottomColor: '#2E2A27',
  },
  leftRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFE8C2',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
    elevation: 3,
  },
  logoImage: { width: 44, height: 44 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnDark: {
    backgroundColor: COLORS.obsidianSoft,
    borderColor: '#3F3A36',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  brandTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: '#7C2D12',
    letterSpacing: 0.3,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, "Times New Roman", serif' }),
  },
  brandAstro: { color: '#7C2D12', fontWeight: '700' },
  brandConnect: { color: '#EA580C', fontWeight: '600' },
  brandTitleDark: { color: COLORS.white },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  badgeDark: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.gold,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF3D1',
    borderWidth: 1.5,
    borderColor: '#F5C478',
    borderRadius: RADIUS.pill,
    paddingVertical: 4,
    paddingLeft: 5,
    paddingRight: 5,
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 2,
  },
  walletIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F5D8A8',
  },
  walletPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#7C2D12',
    letterSpacing: -0.2,
  },
  walletPlusCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightBtn: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: '#EA580C',
  },
  rightBtnDark: {
    backgroundColor: COLORS.primary,
  },
  rightText: { fontSize: 12, fontWeight: '700', color: COLORS.white },
  rightTextDark: { color: COLORS.white },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 13,
    marginBottom: 10,
    ...SHADOWS.card,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
    paddingBottom: 10,
    minHeight: 60,
    ...SHADOWS.tabBar,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    minHeight: 44,
  },
  navIconWrap: {
    width: 44,
    height: 30,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  navIconWrapActive: {
    backgroundColor: COLORS.primarySoft,
  },
  navText: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  navTextActive: { color: COLORS.primaryDark, fontWeight: '800' },
});
