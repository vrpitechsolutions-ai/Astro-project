import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Linking } from 'react-native';
import { COLORS } from '../../theme/colors';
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
      <View style={styles.brandBlock}>
        <Text style={styles.brandTitle}>AstroConnect</Text>
        <Text style={styles.brandSub}>{isAstro ? 'Astrologer portal' : 'User portal'}</Text>
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      <View style={styles.roleSwitch}>
        {(['USER', 'ASTROLOGER'] as Role[]).map((r) => (
          <TouchableOpacity key={r} onPress={() => { setRole(r); setOtpSent(false); setOtp(''); setRequestId(null); setError(null); setInfo(null); }} style={[styles.roleBtn, role === r && styles.roleBtnActive]}>
            <Text style={[styles.roleBtnText, role === r && styles.roleBtnTextActive]}>{r}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {mode === 'signup' && (
        <>
          <Text style={styles.label}>{isAstro ? 'Full name (as per documents)' : 'Full name'}</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Enter your name" style={styles.input} placeholderTextColor={COLORS.muted} />
        </>
      )}

      <Text style={styles.label}>{isAstro ? 'Registered mobile number' : 'Mobile number (+91)'}</Text>
      <View style={styles.phoneRow}>
        <TextInput
          value={mobile}
          onChangeText={(v) => { setMobile(v); setOtpSent(false); setRequestId(null); }}
          placeholder="+91 98765 43210"
          keyboardType="phone-pad"
          style={[styles.input, styles.phoneInput]}
          placeholderTextColor={COLORS.muted}
        />
        <TouchableOpacity onPress={handleSendOtp} style={[styles.sendOtpBtn, !canSendOtp && styles.disabledBtn]} disabled={!canSendOtp}>
          {busyAction === 'otp' ? <ActivityIndicator color={COLORS.navy} /> : <Text style={styles.sendOtpText}>{resendAfter > 0 ? `${resendAfter}s` : (otpSent ? 'Resend' : 'Send OTP')}</Text>}
        </TouchableOpacity>
      </View>
      {otpSent ? <Text style={styles.sentHint}>OTP sent to +91 {normalizedMobile}{requestId ? '' : ''}</Text> : null}

      <Text style={styles.label}>Enter 6-digit OTP</Text>
      <TextInput value={otp} onChangeText={setOtp} placeholder="Enter OTP" keyboardType="number-pad" style={styles.input} placeholderTextColor={COLORS.muted} maxLength={6} />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {info ? <Text style={styles.infoText}>{info}</Text> : null}

      <TouchableOpacity onPress={handleSubmit} style={[styles.goldBtn, busyAction === 'submit' && styles.disabledBtn]} disabled={busyAction === 'submit'}>
        {busyAction === 'submit' ? <ActivityIndicator color={COLORS.navy} /> : <Text style={styles.goldBtnText}>{mode === 'signup' ? (isAstro ? 'Submit application' : 'Create account') : 'Verify & login'}</Text>}
      </TouchableOpacity>

      {mode === 'login' ? (
        <>
          <TouchableOpacity onPress={() => { setMode('signup'); setError(null); setInfo(null); }} style={{ marginTop: 14 }}>
            <Text style={styles.linkText}>{isAstro ? 'New astrologer?  Apply to join' : "Don't have an account?  Sign up"}</Text>
          </TouchableOpacity>
          {isAstro && (
            <View style={styles.pendingCard}>
              <Text style={styles.pendingTitle}>Pending verification</Text>
              <Text style={styles.pendingText}>Verification pending - our team is reviewing your credentials</Text>
              {supportPhone ? <TouchableOpacity onPress={() => Linking.openURL(`tel:${supportPhone}`)}><Text style={styles.linkText}>Call support: {supportPhone}</Text></TouchableOpacity> : null}
              {!supportPhone && supportEmail ? <TouchableOpacity onPress={() => Linking.openURL(`mailto:${supportEmail}`)}><Text style={styles.linkText}>Email support: {supportEmail}</Text></TouchableOpacity> : null}
              {!supportPhone && !supportEmail ? <Text style={styles.linkText}>Contact support</Text> : null}
            </View>
          )}
          {role === 'USER' && <Text style={styles.terms}>By continuing you accept Terms & Privacy Policy</Text>}
        </>
      ) : (
        <>
          <TouchableOpacity onPress={() => { setMode('login'); setError(null); setInfo(null); }} style={{ marginTop: 14 }}>
            <Text style={styles.linkText}>Already have an account?  Login</Text>
          </TouchableOpacity>
          {supportPhone ? <TouchableOpacity onPress={() => Linking.openURL(`tel:${supportPhone}`)} style={{ marginTop: 10 }}><Text style={styles.linkText}>Support: {supportPhone}</Text></TouchableOpacity> : null}
          {!supportPhone && supportEmail ? <TouchableOpacity onPress={() => Linking.openURL(`mailto:${supportEmail}`)} style={{ marginTop: 10 }}><Text style={styles.linkText}>Support: {supportEmail}</Text></TouchableOpacity> : null}
          <Text style={styles.terms}>By continuing you accept Terms & Privacy Policy</Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', backgroundColor: COLORS.bg, padding: 24 },
  brandBlock: { backgroundColor: COLORS.goldSoft, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, padding: 16, marginBottom: 6 },
  brandTitle: { fontSize: 28, fontWeight: '800', color: COLORS.navy },
  brandSub: { fontSize: 12, color: COLORS.muted, marginTop: 4, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginTop: 14 },
  subtitle: { fontSize: 13, color: COLORS.muted, marginTop: 4, marginBottom: 16, lineHeight: 18 },
  roleSwitch: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  roleBtn: { flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', backgroundColor: COLORS.card },
  roleBtnActive: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  roleBtnText: { color: COLORS.text, fontWeight: '600', fontSize: 13 },
  roleBtnTextActive: { color: COLORS.text },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.text, marginBottom: 6, marginTop: 6 },
  input: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, marginBottom: 8, color: COLORS.text },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  phoneInput: { flex: 1, marginBottom: 0 },
  sendOtpBtn: { backgroundColor: COLORS.goldSoft, borderWidth: 1, borderColor: COLORS.gold, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 8, minWidth: 88, alignItems: 'center' },
  sendOtpText: { color: COLORS.navy, fontWeight: '700', fontSize: 12 },
  sentHint: { fontSize: 11, color: COLORS.green, marginBottom: 6, marginTop: 2 },
  goldBtn: { backgroundColor: COLORS.gold, padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10, minHeight: 48, justifyContent: 'center' },
  goldBtnText: { color: COLORS.navy, fontWeight: '700', fontSize: 14 },
  outlineBtn: { marginTop: 10, padding: 13, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, alignItems: 'center' },
  outlineBtnText: { color: COLORS.navy, fontWeight: '600', fontSize: 14 },
  terms: { fontSize: 11, color: COLORS.muted, textAlign: 'center', marginTop: 12 },
  linkText: { color: COLORS.indigo, fontWeight: '600', fontSize: 13, textAlign: 'center' },
  pendingCard: { backgroundColor: COLORS.goldSoft, padding: 12, borderRadius: 8, marginTop: 16 },
  pendingTitle: { fontWeight: '700', color: COLORS.navy, fontSize: 13 },
  pendingText: { color: COLORS.text, fontSize: 12, marginTop: 2, marginBottom: 8 },
  errorText: { color: COLORS.red, fontSize: 12, marginTop: 6 },
  infoText: { color: COLORS.green, fontSize: 12, marginTop: 6 },
  disabledBtn: { opacity: 0.7 },
});
