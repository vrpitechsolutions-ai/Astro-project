import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Image, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Linking, Platform } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../../theme/colors';
import { authService } from '../../services/authService';
import { supportService } from '../../services/supportService';
import type { Role, Session, SupportConfig } from '../../lib/api/types';

type Mode = 'login' | 'signup';

export function AuthScreen({ onAuthenticated }: { onAuthenticated: (session: Session) => void }) {
  const [mode, setMode] = useState<Mode>('login');
  const [role, setRole] = useState<Role>('USER');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('9876543210');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [resendAfter, setResendAfter] = useState(0);
  const [busyAction, setBusyAction] = useState<'otp' | 'submit' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [support, setSupport] = useState<SupportConfig | null>(null);

  const isAstro = role === 'ASTROLOGER';
  const title = mode === 'signup'
    ? (isAstro ? 'Join as Astrologer' : 'Create your account')
    : (isAstro ? 'Welcome back, Guru' : 'Talk to verified astrologers in minutes');
  const subtitle = mode === 'signup'
    ? (isAstro ? 'Apply with your details. Our team will verify your credentials.' : 'Sign up with your mobile number to get started.')
    : (isAstro ? 'Sign in with your registered mobile number to start taking consultations.' : 'Sign in with your mobile number to generate your Kundali & consult.');

  useEffect(() => {
    let mounted = true;
    supportService.getConfig(isAstro ? 'ASTROLOGER' : 'USER').then((res) => {
      if (mounted) setSupport(res);
    }).catch(() => {
      if (mounted) setSupport(null);
    });
    return () => { mounted = false; };
  }, [isAstro]);

  useEffect(() => {
    if (resendAfter <= 0) return;
    const t = setTimeout(() => setResendAfter((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendAfter]);

  const normalizedMobile = useMemo(() => mobile.replace(/\D/g, '').slice(-10), [mobile]);
  const canSendOtp = normalizedMobile.length === 10 && resendAfter === 0 && busyAction !== 'otp';

  async function handleSendOtp() {
    if (!canSendOtp) return;
    setBusyAction('otp');
    setError(null);
    setInfo(null);
    try {
      const res = await authService.requestOtp(normalizedMobile, role, mode === 'signup' ? 'SIGNUP' : 'LOGIN');
      setOtpSent(true);
      setRequestId(res.requestId);
      setResendAfter(res.resendAfterSeconds ?? 30);
      setInfo(res.devOtp ? `OTP sent. Dev OTP: ${res.devOtp}` : `OTP sent to +91 ${normalizedMobile}`);
    } catch (e: any) {
      setError(e?.message || 'Could not send OTP');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSubmit() {
    if (busyAction) return;
    if (normalizedMobile.length !== 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    if (otp.trim().length < 4) {
      setError('Enter the OTP');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Enter your name');
      return;
    }
    setBusyAction('submit');
    setError(null);
    setInfo(null);
    try {
      const verification = await authService.verifyOtp(normalizedMobile, otp.trim(), role, mode === 'signup' ? 'SIGNUP' : 'LOGIN');
      const session = mode === 'signup'
        ? await authService.signup({ verificationToken: verification.verificationToken, role, name: name.trim() })
        : await authService.login({ verificationToken: verification.verificationToken, role });
      if (session.principal.role === 'ASTROLOGER' && session.principal.status && session.principal.status !== 'APPROVED' && session.principal.status !== 'ACTIVE') {
        setInfo(session.principal.status === 'PENDING_VERIFICATION' ? 'Verification pending - our team is reviewing your credentials' : `Account status: ${session.principal.status}`);
        return;
      }
      onAuthenticated(session);
    } catch (e: any) {
      const msg = e?.message || 'Authentication failed';
      setError(msg);
      if (String(msg).toLowerCase().includes('pending')) {
        setInfo('Verification pending - our team is reviewing your credentials');
      }
    } finally {
      setBusyAction(null);
    }
  }

  const supportPhone = support?.phone || '';
  const supportEmail = support?.email || '';

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Refined Luxury Light Brand Masthead */}
      <View style={styles.heroCard}>
        <View style={styles.heroAccentBar} />
        <View style={styles.heroRow}>
          <View style={styles.brandInline}>
            <View style={styles.logoOuterRing}>
              <View style={styles.logoMark}>
                <Image
                  source={require('../../../assets/icon.png')}
                  style={styles.logoImage}
                  resizeMode="cover"
                  accessibilityLabel="AstroConnect logo"
                />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.brandTitle}>
                <Text style={styles.brandAstro}>Astro</Text>
                <Text style={styles.brandConnect}>Connect</Text>
              </Text>
              <Text style={styles.heroTagline}>VEDIC PRECISION • PRIVATE GUIDANCE</Text>
            </View>
          </View>
          <View style={styles.heroBadge}>
            <View style={styles.heroBadgeDot} />
            <Text style={styles.heroBadgeText}>{isAstro ? 'Astrologer' : 'User'}</Text>
          </View>
        </View>
      </View>

      {/* Main Form Card */}
      <View style={styles.formCard}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {/* Role Switch */}
        <View style={styles.roleSwitch}>
          {(['USER', 'ASTROLOGER'] as Role[]).map((r) => {
            const active = role === r;
            return (
              <TouchableOpacity
                key={r}
                onPress={() => {
                  setRole(r);
                  setOtpSent(false);
                  setOtp('');
                  setRequestId(null);
                  setError(null);
                  setInfo(null);
                }}
                style={[styles.roleBtn, active && styles.roleBtnActive]}
                activeOpacity={0.8}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <MaterialCommunityIcons
                  name={r === 'USER' ? (active ? 'account' : 'account-outline') : (active ? 'account-star' : 'account-star-outline')}
                  size={17}
                  color={active ? '#EA580C' : '#9A7B56'}
                />
                <Text style={[styles.roleBtnText, active && styles.roleBtnTextActive]}>
                  {r === 'USER' ? 'User' : 'Astrologer'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {mode === 'signup' && (
          <>
            <Text style={styles.label}>{isAstro ? 'Full name (as per documents)' : 'Full name'}</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="person-outline" size={18} color={COLORS.muted} style={styles.inputIcon} />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                style={styles.input}
                placeholderTextColor={COLORS.muted}
              />
            </View>
          </>
        )}

        <Text style={styles.label}>{isAstro ? 'Registered mobile number' : 'Mobile number (+91)'}</Text>
        <View style={styles.phoneRow}>
          <View style={[styles.inputWrap, styles.phoneInput]}>
            <Ionicons name="call-outline" size={18} color={COLORS.muted} style={styles.inputIcon} />
            <TextInput
              value={mobile}
              onChangeText={(v) => { setMobile(v); setOtpSent(false); setRequestId(null); }}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
              style={styles.input}
              placeholderTextColor={COLORS.muted}
            />
          </View>
          <TouchableOpacity
            onPress={handleSendOtp}
            style={[styles.sendOtpBtn, !canSendOtp && styles.disabledBtn]}
            disabled={!canSendOtp}
            activeOpacity={0.8}
          >
            {busyAction === 'otp' ? (
              <ActivityIndicator color={COLORS.primaryDark} />
            ) : (
              <Text style={styles.sendOtpText}>
                {resendAfter > 0 ? `${resendAfter}s` : (otpSent ? 'Resend' : 'Send OTP')}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {otpSent ? (
          <View style={styles.sentBanner}>
            <Ionicons name="checkmark-circle" size={15} color={COLORS.green} />
            <Text style={styles.sentHint}>OTP sent to +91 {normalizedMobile}{requestId ? '' : ''}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Enter 6-digit OTP</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="key-outline" size={18} color={COLORS.muted} style={styles.inputIcon} />
          <TextInput
            value={otp}
            onChangeText={setOtp}
            placeholder="Enter OTP"
            keyboardType="number-pad"
            style={[styles.input, { letterSpacing: 4, fontWeight: '700' }]}
            placeholderTextColor={COLORS.muted}
            maxLength={6}
          />
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={16} color={COLORS.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {info ? (
          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={16} color={COLORS.green} />
            <Text style={styles.infoText}>{info}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          onPress={handleSubmit}
          style={[styles.primaryBtn, busyAction === 'submit' && styles.disabledBtn]}
          disabled={busyAction === 'submit'}
          activeOpacity={0.85}
        >
          {busyAction === 'submit' ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Text style={styles.primaryBtnText}>
                {mode === 'signup' ? (isAstro ? 'Submit application' : 'Create account') : 'Verify & login'}
              </Text>
              <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
            </>
          )}
        </TouchableOpacity>

        {mode === 'login' ? (
          <>
            <TouchableOpacity
              onPress={() => { setMode('signup'); setError(null); setInfo(null); }}
              style={styles.linkBtn}
            >
              <Text style={styles.linkText}>
                {isAstro ? 'New astrologer?  Apply to join' : "Don't have an account?  Sign up"}
              </Text>
            </TouchableOpacity>
            {isAstro && (
              <View style={styles.pendingCard}>
                <View style={styles.pendingHeader}>
                  <Ionicons name="hourglass-outline" size={16} color={COLORS.primaryDark} />
                  <Text style={styles.pendingTitle}>Pending verification</Text>
                </View>
                <Text style={styles.pendingText}>Verification pending - our team is reviewing your credentials</Text>
                {supportPhone ? (
                  <TouchableOpacity onPress={() => Linking.openURL(`tel:${supportPhone}`)}>
                    <Text style={styles.linkText}>Call support: {supportPhone}</Text>
                  </TouchableOpacity>
                ) : null}
                {!supportPhone && supportEmail ? (
                  <TouchableOpacity onPress={() => Linking.openURL(`mailto:${supportEmail}`)}>
                    <Text style={styles.linkText}>Email support: {supportEmail}</Text>
                  </TouchableOpacity>
                ) : null}
                {!supportPhone && !supportEmail ? (
                  <Text style={styles.linkText}>Contact support</Text>
                ) : null}
              </View>
            )}
          </>
        ) : (
          <>
            <TouchableOpacity
              onPress={() => { setMode('login'); setError(null); setInfo(null); }}
              style={styles.linkBtn}
            >
              <Text style={styles.linkText}>Already have an account?  Login</Text>
            </TouchableOpacity>
            {supportPhone ? (
              <TouchableOpacity onPress={() => Linking.openURL(`tel:${supportPhone}`)} style={{ marginTop: 8 }}>
                <Text style={styles.linkText}>Support: {supportPhone}</Text>
              </TouchableOpacity>
            ) : null}
            {!supportPhone && supportEmail ? (
              <TouchableOpacity onPress={() => Linking.openURL(`mailto:${supportEmail}`)} style={{ marginTop: 8 }}>
                <Text style={styles.linkText}>Support: {supportEmail}</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.trustRow}>
        <View style={styles.trustItem}>
          <Ionicons name="lock-closed-outline" size={13} color={COLORS.muted} />
          <Text style={styles.trustText}>Encrypted</Text>
        </View>
        <View style={styles.trustDot} />
        <View style={styles.trustItem}>
          <Ionicons name="shield-checkmark-outline" size={13} color={COLORS.muted} />
          <Text style={styles.trustText}>Verified Gurus</Text>
        </View>
        <View style={styles.trustDot} />
        <View style={styles.trustItem}>
          <Ionicons name="eye-off-outline" size={13} color={COLORS.muted} />
          <Text style={styles.trustText}>100% Private</Text>
        </View>
      </View>
      <Text style={styles.terms}>By continuing you accept Terms & Privacy Policy</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', backgroundColor: '#FFF9EC', padding: 16, paddingVertical: 14 },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F5D8A8',
    overflow: 'hidden',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  heroAccentBar: {
    height: 3.5,
    backgroundColor: '#F59E0B',
    width: '100%',
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  brandInline: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  logoOuterRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#F5C478',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFE8C2',
    borderWidth: 1.5,
    borderColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: { width: 46, height: 46 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF7E6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#F5C478',
  },
  heroBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EA580C',
  },
  heroBadgeText: { fontSize: 10, fontWeight: '800', color: '#9A3412', letterSpacing: 0.3 },
  brandTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#7C2D12',
    letterSpacing: 0.3,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, "Times New Roman", serif' }),
  },
  brandAstro: { color: '#7C2D12', fontWeight: '700' },
  brandConnect: { color: '#EA580C', fontWeight: '600' },
  heroTagline: { fontSize: 9, color: '#92400E', marginTop: 2, fontWeight: '700', letterSpacing: 0.9 },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: '#F5D8A8',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  title: { fontSize: 18, fontWeight: '800', color: '#451A03', letterSpacing: -0.2 },
  subtitle: { fontSize: 12, color: '#92400E', marginTop: 3, marginBottom: 11, lineHeight: 16 },
  roleSwitch: {
    flexDirection: 'row',
    backgroundColor: '#FBF3E4',
    borderRadius: 12,
    padding: 4,
    gap: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EFE0C4',
  },
  roleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    borderRadius: 9,
  },
  roleBtnActive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3D9B1',
    shadowColor: '#7C2D12',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  roleBtnText: { color: '#9A7B56', fontWeight: '600', fontSize: 13, letterSpacing: 0.1 },
  roleBtnTextActive: { color: '#7C2D12', fontWeight: '800' },
  label: { fontSize: 11, fontWeight: '700', color: '#78350F', marginBottom: 4, marginTop: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFDF7',
    borderWidth: 1,
    borderColor: '#F3CFA0',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    minHeight: 42,
    marginBottom: 2,
  },
  inputIcon: { marginRight: 7 },
  input: { flex: 1, fontSize: 14, color: '#451A03', paddingVertical: 8 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  phoneInput: { flex: 1, marginBottom: 0 },
  sendOtpBtn: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    paddingHorizontal: 12,
    minHeight: 42,
    borderRadius: RADIUS.sm,
    minWidth: 86,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOtpText: { color: '#78350F', fontWeight: '800', fontSize: 12 },
  sentBanner: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3, marginBottom: 2 },
  sentHint: { fontSize: 11, color: COLORS.green, fontWeight: '600' },
  primaryBtn: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#EA580C',
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    minHeight: 44,
    shadowColor: '#C2410C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 14, letterSpacing: 0.2 },
  linkBtn: { marginTop: 10, paddingVertical: 4 },
  linkText: { color: '#C2410C', fontWeight: '700', fontSize: 12, textAlign: 'center' },
  pendingCard: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: 10,
    borderRadius: RADIUS.md,
    marginTop: 10,
  },
  pendingHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  pendingTitle: { fontWeight: '800', color: COLORS.primaryDark, fontSize: 12 },
  pendingText: { color: COLORS.textSecondary, fontSize: 11, lineHeight: 16, marginBottom: 6 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    padding: 8,
    borderRadius: RADIUS.sm,
    marginTop: 8,
  },
  errorText: { color: COLORS.red, fontSize: 11, fontWeight: '600', flex: 1 },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.greenSoft,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
    padding: 8,
    borderRadius: RADIUS.sm,
    marginTop: 8,
  },
  infoText: { color: COLORS.green, fontSize: 11, fontWeight: '600', flex: 1 },
  disabledBtn: { opacity: 0.55 },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 11,
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  trustText: { fontSize: 10, color: '#92400E', fontWeight: '600' },
  trustDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#F5C478' },
  terms: { fontSize: 10, color: '#92400E', textAlign: 'center', marginTop: 4 },
});
