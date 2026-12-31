import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TermsPrivacyScreen } from './TermsPrivacyScreen';
import { Alert, Modal, View, Text, Image, TextInput, TouchableOpacity, StyleSheet, ScrollView, BackHandler, Animated, Easing, Platform, Linking } from 'react-native';
import { LANGUAGE_LABELS, useLanguage, type SupportedLanguage } from '../../languages';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../../theme/colors';
import { TopBar, Card, BottomNav, IconBadge } from '../../components/common/UI';
import { apiClient } from '../../lib/api/client';
import { astrologerService } from '../../services/astrologerService';
import { consultationService } from '../../services/consultationService';
import { contentService } from '../../services/contentService';
import { remedyService } from '../../services/remedyService';
import { supportService } from '../../services/supportService';
import { userService } from '../../services/userService';
import { walletService } from '../../services/walletService';
import type {
  AstrologerCard, Consultation, ConsultationHistory, DailyContent, Kundali, Message, Offer, Quotation, Remedy, Review, Transaction, UserMe,
} from '../../lib/api/types';

type UserTab = 'Home' | 'Consult' | 'Kundali' | 'History' | 'Profile';
type UserScreen = 'main' | 'birth' | 'calculating' | 'astrologerProfile' | 'connecting' | 'call' | 'chat' | 'callEnded' | 'wallet' | 'remedies';

type AstroUi = {
  id: string;
  name: string;
  initials: string;
  level: string;
  lang: string;
  rate: number;
  rating: string;
  calls: string;
  exp: string;
  online: boolean;
  about: string;
  skills: string[];
  reviews: Review[];
};

type Settlement = {
  total?: number;
  minutes?: number;
  astrologerEarning?: number;
  firstCallBonus?: number;
  offerApplied?: boolean;
};

function mapAstro(a: AstrologerCard, reviews: Review[] = []): AstroUi {
  const name = String(a.name || 'Astrologer');
  return {
    id: a.id,
    name,
    initials: name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase(),
    level: String(a.level || 'Expert'),
    lang: Array.isArray(a.languages) && a.languages.length ? a.languages.join(', ') : 'Hindi, English',
    rate: Number(a.price ?? a.consultationRatePerMin ?? 10),
    rating: Number(a.rating ?? 5).toFixed(1),
    calls: Number(a.totalCalls ?? 0).toLocaleString('en-IN'),
    exp: a.experienceYears ? `${a.experienceYears} yrs` : 'Experienced',
    online: Boolean(a.online),
    about: String(a.bio || 'Verified Vedic astrologer offering personalized guidance.'),
    skills: Array.isArray(a.specialities) ? a.specialities : [],
    reviews,
  };
}

function field(value: unknown, key: string): any {
  return value && typeof value === 'object' ? (value as Record<string, any>)[key] : undefined;
}

function formatDate(value?: unknown) {
  if (!value) return '';
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}


function PulseHalo({ children, size = 122 }: { children: React.ReactNode; size?: number }) {
  const pulse1 = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;
  const pulse3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const createLoop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 2400,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 0,
            useNativeDriver: false,
          }),
        ]),
      );

    const a1 = createLoop(pulse1, 0);
    const a2 = createLoop(pulse2, 800);
    const a3 = createLoop(pulse3, 1600);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [pulse1, pulse2, pulse3]);

  const renderRing = (anim: Animated.Value, key: string) => (
    <Animated.View
      key={key}
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: 'rgba(245, 158, 11, 0.22)',
        borderWidth: 1.5,
        borderColor: 'rgba(234, 88, 12, 0.45)',
        opacity: anim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.85, 0.28, 0] }),
        transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.95] }) }],
      }}
    />
  );

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
      {renderRing(pulse1, 'p1')}
      {renderRing(pulse2, 'p2')}
      {renderRing(pulse3, 'p3')}
      {children}
    </View>
  );
}

export function UserNavigator({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<UserTab>('Home');
  const [screen, setScreen] = useState<UserScreen>('birth');
  const { language, setLanguage, t } = useLanguage();
  const [pendingLanguage, setPendingLanguage] = useState<SupportedLanguage>(language);
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const consultFilterScrollRef = useRef<ScrollView>(null);
  const consultFilterScrollX = useRef(0);
  const [balance, setBalance] = useState(0);
  const [rechargeAmt, setRechargeAmt] = useState(100);
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [tob, setTob] = useState('');
  const [pob, setPob] = useState('');
  const [gender, setGender] = useState('Female');
  const [astroList, setAstroList] = useState<AstroUi[]>([]);
  const [selectedAstroId, setSelectedAstroId] = useState<string | null>(null);
  const [astroReviews, setAstroReviews] = useState<Review[]>([]);
  const [profile, setProfile] = useState<UserMe | null>(null);
  const [kundali, setKundali] = useState<Kundali | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [history, setHistory] = useState<ConsultationHistory[]>([]);
  const [freeRemedies, setFreeRemedies] = useState<Remedy[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [daily, setDaily] = useState<DailyContent | null>(null);
  const [activeConsultation, setActiveConsultation] = useState<Consultation | null>(null);
  const [pendingMode, setPendingMode] = useState<'AUDIO' | 'CHAT'>('AUDIO');
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [settlement, setSettlement] = useState<Settlement | null>(null);
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(0);
  const [reviewNote, setReviewNote] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'All' | 'Calls' | 'Chat'>('All');

  const [consultFilter, setConsultFilter] = useState('All');
  const [consultSearch, setConsultSearch] = useState('');
  const [remedyTab, setRemedyTab] = useState<'Free remedies' | 'Pooja quotations'>('Pooja quotations');
  const [calcProgress, setCalcProgress] = useState(0);
  const astro: AstroUi = astroList.find((a) => a.id === selectedAstroId) || astroList[0] || {
    id: '', name: 'Loading...', initials: '..', level: '', lang: '', rate: 0, rating: '-', calls: '0', exp: '', online: false, about: 'Loading astrologer details...', skills: [], reviews: [],
  };

  const showError = useCallback((err: unknown, title = 'Request failed') => {
    const message = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Please try again.';
    Alert.alert(title, message);
  }, []);

  const loadAll = useCallback(async () => {
    const results = await Promise.allSettled([
      userService.getMe(),
      userService.getKundali(),
      astrologerService.list({ limit: 100 }),
      walletService.getMe(),
      walletService.getTransactions(),
      consultationService.list({ limit: 50 }),
      remedyService.getFree(),
      remedyService.getMine(),
      contentService.getOffers(),
      contentService.getDaily(),
    ]);
    const value = <T,>(index: number): T | undefined => {
      const r = results[index];
      return r && r.status === 'fulfilled' ? (r.value as T) : undefined;
    };
    const me = value<UserMe>(0);
    if (me) {
      setProfile(me);
      setFullName(String(me.name || ''));
      setDob(String(me.dob || ''));
      setTob(String(me.birthTime || ''));
      setPob(String(me.birthPlace || ''));
      if (me.gender) setGender(String(me.gender));
      if (me.dob || me.profileCompleted) setScreen((prev) => (prev === 'birth' ? 'main' : prev));
    }
    const k = value<Kundali>(1);
    if (k) setKundali(k);
    const list = value<{ items: AstrologerCard[] }>(2);
    if (list) setAstroList(list.items.map((a) => mapAstro(a)));
    const w = value<{ balance: number; entries?: Transaction[] }>(3);
    if (w) {
      setBalance(Number(w.balance || 0));
      setTransactions(w.entries || []);
    }
    const tx = value<{ items: Transaction[] }>(4);
    if (tx) setTransactions(tx.items);
    const consults = value<{ items: ConsultationHistory[] }>(5);
    if (consults) setHistory(consults.items);
    const free = value<{ items: Remedy[] }>(6);
    if (free) setFreeRemedies(free.items);
    const quotes = value<{ items: Quotation[] }>(7);
    if (quotes) setQuotations(quotes.items);
    const off = value<{ items: Offer[] }>(8);
    if (off) setOffers(off.items);
    const d = value<DailyContent>(9);
    if (d) setDaily(d);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openAstroProfile = useCallback(async (id: string) => {
    setSelectedAstroId(id);
    setScreen('astrologerProfile');
    try {
      const [detail, reviews] = await Promise.all([astrologerService.getById(id), astrologerService.getReviews(id)]);
      setAstroList((prev) => prev.map((a) => a.id === id ? mapAstro({ ...a, ...detail } as AstrologerCard, reviews.items) : a));
      setAstroReviews(reviews.items);
    } catch (err) {
      showError(err, 'Could not load astrologer details');
    }
  }, [showError]);

  const loadMessages = useCallback(async (id: string) => {
    try {
      const res = await consultationService.getMessages(id);
      setChatMessages(res.items);
    } catch (err) {
      showError(err, 'Could not load messages');
    }
  }, [showError]);

  const startConsultation = useCallback(async (mode: 'AUDIO' | 'CHAT', id?: string) => {
    const targetId = id || selectedAstroId || astro?.id;
    if (!targetId || busy) return;
    setBusy(true);
    try {
      const consultation = await consultationService.create({ astrologerId: targetId, mode, topic: 'General' });
      setPendingMode(mode);
      setActiveConsultation(consultation);
      setChatMessages([]);
      setScreen('connecting');
    } catch (err) {
      showError(err, 'Could not start consultation');
    } finally {
      setBusy(false);
    }
  }, [astro?.id, busy, selectedAstroId, showError]);

  const connectNow = useCallback(async () => {
    if (!activeConsultation || busy) return;
    setBusy(true);
    try {
      if (activeConsultation.status === 'RINGING') {
        await consultationService.cancel(activeConsultation.id);
      }
      const res = await apiClient.post<{ consultation: Consultation }>('/consultations/start', {
        astrologerId: activeConsultation.astrologerId || selectedAstroId || astro?.id,
        mode: pendingMode,
        topic: activeConsultation.topic || 'General',
      });
      setActiveConsultation(res.consultation);
      if (pendingMode === 'CHAT') await loadMessages(res.consultation.id);
      setScreen(pendingMode === 'CHAT' ? 'chat' : 'call');
      await loadAll();
    } catch (err) {
      showError(err, 'Could not connect');
    } finally {
      setBusy(false);
    }
  }, [activeConsultation, astro?.id, busy, loadAll, loadMessages, pendingMode, selectedAstroId, showError]);

  const cancelConsultation = useCallback(async () => {
    if (activeConsultation && ['RINGING', 'ACTIVE'].includes(String(activeConsultation.status))) {
      try {
        await consultationService.cancel(activeConsultation.id);
      } catch (err) {
        showError(err, 'Could not cancel consultation');
      }
    }
    setActiveConsultation(null);
    setScreen('main');
    setTab('Consult');
    await loadAll();
  }, [activeConsultation, loadAll, showError]);

  useEffect(() => {
    if (screen !== 'connecting' || !activeConsultation || activeConsultation.status !== 'RINGING') return;
    const id = setInterval(async () => {
      try {
        const current = await consultationService.getActive();
        if (current && current.id === activeConsultation.id && current.status === 'ACTIVE') {
          setActiveConsultation(current);
          if (String(current.mode) === 'CHAT') await loadMessages(current.id);
          setScreen(String(current.mode) === 'CHAT' ? 'chat' : 'call');
        } else if (!current) {
          Alert.alert('Request ended', 'The astrologer is not available right now.', [{ text: 'OK', onPress: () => setScreen('main') }]);
          clearInterval(id);
        }
      } catch {
        clearInterval(id);
      }
    }, 2000);
    return () => clearInterval(id);
  }, [screen, activeConsultation, loadMessages]);

  const endActiveConsultation = useCallback(async () => {
    if (!activeConsultation) {
      setScreen('callEnded');
      return;
    }
    setBusy(true);
    try {
      const res = await apiClient.post<Settlement>(`/consultations/${activeConsultation.id}/end`, {});
      setSettlement(res);
      setScreen('callEnded');
      await loadAll();
    } catch (err) {
      showError(err, 'Could not end consultation');
    } finally {
      setBusy(false);
    }
  }, [activeConsultation, loadAll, showError]);

  const submitRating = useCallback(async () => {
    if (activeConsultation && rating > 0) {
      try {
        await consultationService.rate(activeConsultation.id, { rating, review: reviewNote || undefined });
      } catch (err) {
        showError(err, 'Could not submit rating');
      }
    }
    setRating(0);
    setReviewNote('');
    setActiveConsultation(null);
    setSettlement(null);
    setScreen('main');
    setTab('History');
    await loadAll();
  }, [activeConsultation, loadAll, rating, reviewNote, showError]);

  const saveBirthDetails = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await userService.saveBirthDetails({
        name: fullName.trim() || undefined,
        dob: dob.trim(),
        birthTime: tob.trim() || 'UNKNOWN',
        birthPlace: pob.trim(),
        gender,
      });
      setProfile(res.profile as UserMe);
      setKundali(res.kundali);
      setScreen('calculating');
    } catch (err) {
      showError(err, 'Could not save birth details');
    } finally {
      setBusy(false);
    }
  }, [busy, dob, fullName, gender, pob, showError, tob]);

  const rechargeWallet = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const order = await walletService.createRechargeOrder(rechargeAmt, 'UPI');
      const res = await walletService.confirmRecharge(order.orderId);
      setBalance(res.balance);
      Alert.alert('Recharge successful', `Rs ${rechargeAmt} added. New balance Rs ${res.balance}.`);
      setScreen('main');
      await loadAll();
    } catch (err) {
      showError(err, 'Recharge failed');
    } finally {
      setBusy(false);
    }
  }, [busy, loadAll, rechargeAmt, showError]);

  const payQuotation = useCallback(async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const order = await remedyService.pay(id);
      await apiClient.post(`/remedies/${id}/pay/confirm`, { providerReference: order.orderId });
      Alert.alert('Payment successful', 'Your pooja quotation is confirmed.');
      await loadAll();
    } catch (err) {
      showError(err, 'Payment failed');
    } finally {
      setBusy(false);
    }
  }, [busy, loadAll, showError]);

  const shareQuotation = useCallback(async (id: string) => {
    try {
      const res = await remedyService.share(id);
      await Linking.openURL(res.whatsappUrl);
      await loadAll();
    } catch (err) {
      showError(err, 'Could not share on WhatsApp');
    }
  }, [loadAll, showError]);

  const sendChat = useCallback(async () => {
    const body = chatInput.trim();
    if (!body || !activeConsultation || busy) return;
    setBusy(true);
    try {
      const message = await consultationService.sendMessage(activeConsultation.id, body);
      setChatMessages((prev) => [...prev, message]);
      setChatInput('');
    } catch (err) {
      showError(err, 'Could not send message');
    } finally {
      setBusy(false);
    }
  }, [activeConsultation, busy, chatInput, showError]);

  useEffect(() => {
    if (screen !== 'calculating') {
      setCalcProgress(0);
      return;
    }
    const totalMs = 10000;
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      setCalcProgress(pct);
      if (elapsed >= totalMs) {
        clearInterval(interval);
        setScreen('main');
        setTab('Home');
        void loadAll();
      }
    }, 100);
    return () => clearInterval(interval);
  }, [screen, loadAll]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'birth') return false;
      if (screen === 'calculating') return true;
      if (screen !== 'main') {
        setScreen('main');
        return true;
      }
      if (tab !== 'Home') {
        setTab('Home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen, tab]);

  if (screen === 'birth') {
    return (
      <ScrollView contentContainerStyle={[styles.formContainer, { padding: 14, paddingTop: 18, paddingBottom: 18 }]} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <TouchableOpacity
            onPress={() => setScreen('main')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: COLORS.card,
              borderWidth: 1,
              borderColor: COLORS.borderStrong,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={18} color="#7C2D12" />
          </TouchableOpacity>
          <View style={styles.formHeaderBadge}>
            <Image
              source={require('../../../assets/icon.png')}
              style={{ width: 46, height: 46 }}
              resizeMode="cover"
              accessibilityLabel="AstroConnect logo"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.pageTitle, { fontSize: 19, marginBottom: 0 }]}>Your Birth Details</Text>
            <Text style={[styles.mutedText, { fontSize: 11, marginTop: 0 }]}>Needed for your Kundali & Shani chart</Text>
          </View>
        </View>

        <Card style={{ padding: 12, marginBottom: 8 }}>
          <Text style={[styles.label, { marginTop: 2, marginBottom: 3 }]}>Full name</Text>
          <View style={[styles.inputWrap, { minHeight: 38 }]}>
            <Ionicons name="person-outline" size={15} color={COLORS.muted} style={styles.inputIcon} />
            <TextInput value={fullName} onChangeText={setFullName} placeholder="Enter your full name" style={[styles.inputInner, { paddingVertical: 6, fontSize: 13 }]} placeholderTextColor={COLORS.muted} />
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { marginTop: 0, marginBottom: 3 }]}>Date of birth</Text>
              <View style={[styles.inputWrap, { minHeight: 38 }]}>
                <Ionicons name="calendar-outline" size={15} color={COLORS.muted} style={styles.inputIcon} />
                <TextInput value={dob} onChangeText={setDob} placeholder="DD/MM/YYYY" style={[styles.inputInner, { paddingVertical: 6, fontSize: 13 }]} placeholderTextColor={COLORS.muted} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { marginTop: 0, marginBottom: 3 }]}>Time of birth</Text>
              <View style={[styles.inputWrap, { minHeight: 38 }]}>
                <Ionicons name="time-outline" size={15} color={COLORS.muted} style={styles.inputIcon} />
                <TextInput value={tob} onChangeText={setTob} placeholder="HH:MM AM" style={[styles.inputInner, { paddingVertical: 6, fontSize: 13 }]} placeholderTextColor={COLORS.muted} />
              </View>
            </View>
          </View>
          <Text style={[styles.helperText, { fontSize: 11, marginTop: 3, marginBottom: 0 }]}>I don't know my exact time</Text>

          <Text style={[styles.label, { marginTop: 8, marginBottom: 3 }]}>Place of birth</Text>
          <View style={[styles.inputWrap, { minHeight: 38 }]}>
            <Ionicons name="location-outline" size={15} color={COLORS.muted} style={styles.inputIcon} />
            <TextInput value={pob} onChangeText={setPob} placeholder="Search city or town" style={[styles.inputInner, { paddingVertical: 6, fontSize: 13 }]} placeholderTextColor={COLORS.muted} />
          </View>
          <View style={[styles.chipRow, { marginTop: 10, marginBottom: 6, gap: 8 }]}>
            {['Mumbai, Maharashtra, India', 'New Delhi, Delhi, India', 'Bengaluru, Karnataka, India'].map((c) => (
              <TouchableOpacity key={c} onPress={() => setPob(c)} style={[styles.chip, { paddingHorizontal: 12, paddingVertical: 6 }]} activeOpacity={0.75}>
                <Text style={[styles.chipText, { fontSize: 11 }]}>{c.split(',')[0]}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 6, marginBottom: 3 }]}>Gender</Text>
          <View style={[styles.chipRow, { marginVertical: 2, gap: 6 }]}>
            {['Female', 'Male', 'Other'].map((g) => (
              <TouchableOpacity key={g} onPress={() => setGender(g)} style={[styles.chip, { flex: 1, alignItems: 'center', paddingVertical: 6 }, gender === g && styles.chipActive]} activeOpacity={0.75}>
                <Text style={[styles.chipText, { fontSize: 12 }, gender === g && styles.chipTextActive]}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <View style={[styles.privacyRow, { marginTop: 2 }]}>
          <Ionicons name="lock-closed" size={13} color={COLORS.green} />
          <Text style={[styles.privacyText, { fontSize: 11 }]}>Your details are private and encrypted</Text>
        </View>

        <TouchableOpacity onPress={saveBirthDetails} disabled={busy} style={[styles.primaryBtn, { marginTop: 8, paddingVertical: 11, minHeight: 44 }]} activeOpacity={0.85}>
          <Ionicons name="sparkles" size={16} color={COLORS.white} />
          <Text style={[styles.primaryBtnText, { fontSize: 14 }]}>{busy ? 'Saving...' : 'Generate my Kundali'}</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  if (screen === 'calculating') {
    const secondsLeft = Math.max(0, Math.ceil((100 - calcProgress) / 10));
    const steps = [
      { label: 'Calculating planetary degrees (Navagraha)', threshold: 25 },
      { label: 'Computing Lagna & Moon sign', threshold: 50 },
      { label: 'Analyzing Shani & Sade Sati position', threshold: 75 },
      { label: 'Finalizing your personalized Kundali', threshold: 100 },
    ];
    const activeStep = steps.find((s) => calcProgress < s.threshold)?.label || 'Your Kundali is ready!';

    return (
      <View style={styles.centerContainerDark}>
        <PulseHalo size={118}>
          <View style={[styles.orbitRing, { marginBottom: 0 }]}>
            <View style={styles.orbitInner}>
              <Image
                source={require('../../../assets/icon.png')}
                style={{ width: 108, height: 108 }}
                resizeMode="cover"
                accessibilityLabel="AstroConnect logo"
              />
            </View>
          </View>
        </PulseHalo>

        <View style={styles.calcStatusCard}>
          <View style={styles.calcBadge}>
            <Ionicons name="sparkles" size={12} color="#D97706" />
            <Text style={styles.calcBadgeText}>VEDIC KUNDALI ENGINE</Text>
          </View>

          <Text style={styles.calcTitle}>Calculating your planets & Shani position</Text>
          <Text style={styles.calcSub}>{activeStep}</Text>

          {/* Animated Progress Bar */}
          <View style={styles.calcTrack}>
            <View style={[styles.calcFill, { width: `${calcProgress}%` }]} />
          </View>
          <View style={styles.calcMetaRow}>
            <Text style={styles.calcPctText}>{calcProgress}% complete</Text>
            <Text style={styles.calcTimeText}>{secondsLeft > 0 ? `Redirecting in ${secondsLeft}s` : 'Opening Home...'}</Text>
          </View>

          {/* Live Step Checklist */}
          <View style={styles.calcChecklist}>
            {steps.map((s) => {
              const done = calcProgress >= s.threshold;
              const current = !done && activeStep === s.label;
              return (
                <View key={s.label} style={styles.calcStepRow}>
                  <Ionicons
                    name={done ? 'checkmark-circle' : current ? 'radio-button-on' : 'ellipse-outline'}
                    size={15}
                    color={done ? COLORS.green : current ? COLORS.primary : COLORS.borderStrong}
                  />
                  <Text
                    style={[
                      styles.calcStepText,
                      done && { color: COLORS.green, fontWeight: '700' },
                      current && { color: '#7C2D12', fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                  >
                    {s.label}
                  </Text>
                </View>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={() => { setScreen('main'); setTab('Home'); }}
            style={styles.calcSkipBtn}
            activeOpacity={0.75}
          >
            <Text style={styles.calcSkipText}>Skip to Home →</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (screen === 'astrologerProfile') {
    return (
      <View style={styles.root}>
        <TopBar title="AstroConnect" badge={`Rs ${balance}`} rightText="Wallet" onRightPress={() => setScreen('wallet')} onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={styles.heroAstroCard}>
            <View style={styles.astroHeaderRow}>
              <View style={styles.astroAvatarLg}>
                <Text style={styles.astroAvatarLgText}>{astro.initials}</Text>
                {astro.online ? <View style={styles.onlineDotLg} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroAstroName}>{astro.name}</Text>
                <Text style={styles.heroAstroMeta}>{astro.lang}  •  {astro.exp} exp</Text>
                <TouchableOpacity
                  onPress={() =>
                    setFollowedIds((prev) =>
                      prev.includes(astro.id) ? prev.filter((id) => id !== astro.id) : [...prev, astro.id],
                    )
                  }
                  style={[
                    styles.levelBadgeDark,
                    followedIds.includes(astro.id) && { borderColor: COLORS.goldBright, backgroundColor: 'rgba(212,160,23,0.22)' },
                  ]}
                  activeOpacity={0.75}
                >
                  <Ionicons
                    name={followedIds.includes(astro.id) ? 'heart' : 'heart-outline'}
                    size={12}
                    color={COLORS.goldBright}
                  />
                  <Text style={styles.levelBadgeDarkText}>
                    {followedIds.includes(astro.id) ? t.astrologer.following : t.astrologer.follow}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Card>

          <View style={styles.statGrid}>
            <Card style={styles.statCard}>
              <Ionicons name="star" size={18} color={COLORS.goldBright} />
              <Text style={styles.statVal}>{astro.rating}</Text>
              <Text style={styles.statLabel}>Rating</Text>
            </Card>
            <Card style={styles.statCard}>
              <Ionicons name="call" size={18} color={COLORS.green} />
              <Text style={styles.statVal}>{astro.calls}</Text>
              <Text style={styles.statLabel}>Calls</Text>
            </Card>
            <Card style={styles.statCard}>
              <Ionicons name="time" size={18} color={COLORS.primary} />
              <Text style={styles.statVal}>8 min</Text>
              <Text style={styles.statLabel}>Avg call</Text>
            </Card>
          </View>

          <Card>
            <Text style={styles.cardTitle}>About</Text>
            <Text style={styles.bodyText}>{astro.about}</Text>
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Specialisations</Text>
            <View style={styles.chipRow}>
              {astro.skills.map((s) => (
                <View key={s} style={styles.skillPill}>
                  <Ionicons name="checkmark-circle" size={13} color={COLORS.primary} />
                  <Text style={styles.skillPillText}>{s}</Text>
                </View>
              ))}
            </View>
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Reviews ({astroReviews.length})</Text>
            {astroReviews.length === 0 ? (
              <Text style={[styles.mutedText, { marginTop: 4 }]}>No reviews yet for this astrologer.</Text>
            ) : astroReviews.map((r) => (
              <View key={r.id} style={styles.reviewBlock}>
                <View style={styles.reviewTop}>
                  <Text style={styles.reviewAuthor}>{String(r.userName || 'Verified user')}</Text>
                  <Text style={styles.reviewDate}>{formatDate(r.createdAt)}</Text>
                </View>
                <Text style={styles.mutedText}>{String(r.review || `${r.rating} stars`)}</Text>
              </View>
            ))}
          </Card>

          <View style={styles.offerPill}>
            <Ionicons name="pricetag" size={14} color={COLORS.primaryDark} />
            <Text style={styles.offerPillText}>{offers[0]?.description || 'First consultation at a special price'}</Text>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity onPress={() => startConsultation('CHAT', astro.id)} disabled={busy || !astro.id} style={[styles.halfBtn, styles.chatActionBtn]} activeOpacity={0.8}>
              <Ionicons name="chatbubble-ellipses-outline" size={17} color={COLORS.obsidian} />
              <Text style={styles.chatActionText}>{t.consultation.chat}  Rs {astro.rate}{t.consultation.perMin}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => startConsultation('AUDIO', astro.id)} disabled={busy || !astro.id} style={[styles.halfBtn, styles.callActionBtn]} activeOpacity={0.85}>
              <Ionicons name="call" size={17} color={COLORS.white} />
              <Text style={styles.callActionText}>{t.consultation.call}  Rs {astro.rate}{t.consultation.perMin}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                setFollowedIds((prev) =>
                  prev.includes(astro.id) ? prev.filter((id) => id !== astro.id) : [...prev, astro.id],
                )
              }
              disabled={!astro.id}
              style={[
                styles.halfBtn,
                styles.chatMiniBtn,
                followedIds.includes(astro.id) && { borderColor: COLORS.primary, backgroundColor: '#FFF3D6' },
              ]}
              activeOpacity={0.8}
            >
              <Ionicons
                name={followedIds.includes(astro.id) ? 'heart' : 'heart-outline'}
                size={17}
                color={followedIds.includes(astro.id) ? COLORS.primary : COLORS.obsidian}
              />
              <Text style={styles.chatActionText}>
                {followedIds.includes(astro.id) ? 'Following' : 'Follow'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'connecting') {
    return (
      <View style={styles.centerContainerDark}>
        <View style={styles.connectingCard}>
          <View style={styles.connectingBadge}>
            <Ionicons name="radio-outline" size={13} color={COLORS.primary} />
            <Text style={styles.connectingBadgeText}>CONNECTING SECURE CALL</Text>
          </View>
          <View style={styles.orbitRing}>
            <View style={styles.orbitAvatar}>
              <Text style={styles.orbitInitials}>{astro.initials}</Text>
            </View>
          </View>
          <Text style={styles.darkMuted}>Calling</Text>
          <Text style={styles.darkHeroTitle}>{astro.name}</Text>
          <View style={styles.balanceOkPill}>
            <Ionicons name="checkmark-circle" size={15} color={COLORS.green} />
            <Text style={styles.balanceOkText}>Balance ₹{balance.toFixed(2)} • Ready</Text>
          </View>
          <TouchableOpacity onPress={connectNow} disabled={busy} style={[styles.primaryBtn, { width: '100%', marginTop: 22 }]} activeOpacity={0.85}>
            <Ionicons name="call" size={17} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>{busy ? 'Connecting...' : 'Connect now'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={cancelConsultation} style={styles.cancelCallPill} activeOpacity={0.75}>
            <Ionicons name="close" size={16} color="#92400E" />
            <Text style={styles.cancelCallText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (screen === 'call') {
    return (
      <View style={styles.callContainer}>
        {/* Top Low-Balance Banner (normal flow — never overlaps avatar) */}
        {balance < 50 && (
          <View style={styles.lowBalBanner}>
            <Ionicons name="warning" size={16} color={COLORS.primaryDark} style={{ marginRight: 8 }} />
            <Text style={styles.lowBalText}>Low balance - Recharge now to continue</Text>
            <TouchableOpacity onPress={() => setScreen('wallet')} style={styles.goldSmallBtn} activeOpacity={0.85}>
              <Text style={styles.goldSmallBtnText}>Recharge</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Center Call Card */}
        <View style={styles.connectingCard}>
          <View style={styles.orbitRing}>
            <View style={styles.orbitAvatar}>
              <Text style={styles.orbitInitials}>{astro.initials}</Text>
            </View>
          </View>
          <Text style={styles.callName}>{astro.name}</Text>
          <View style={[styles.levelBadgeDark, { alignSelf: 'center', marginTop: 6 }]}>
            <Ionicons name="shield-checkmark" size={12} color={COLORS.goldBright} />
            <Text style={styles.levelBadgeDarkText}>{astro.level}</Text>
          </View>
          <Text style={styles.callTimer}>LIVE</Text>
          <Text style={styles.callOffer}>₹{Number(activeConsultation?.ratePerMin ?? astro.rate)}/min • {activeConsultation?.offerApplied ? 'First-call offer applied' : 'Billed per minute'}</Text>

          <View style={styles.callControlsRow}>
            {[
              { icon: 'mic-off-outline' as const, label: 'Mute' },
              { icon: 'volume-high-outline' as const, label: 'Speaker' },
              { icon: 'chatbubble-outline' as const, label: 'Chat' },
            ].map((c) => (
              <View key={c.label} style={styles.callCtrlItem}>
                <View style={styles.callCtrlCircle}>
                  <Ionicons name={c.icon} size={21} color="#7C2D12" />
                </View>
                <Text style={styles.callCtrlLabel}>{c.label}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity onPress={endActiveConsultation} disabled={busy} style={styles.endCallBtn} activeOpacity={0.85}>
            <Ionicons name="call" size={19} color={COLORS.white} style={{ transform: [{ rotate: '135deg' }] }} />
            <Text style={styles.endCallText}>{busy ? 'Ending...' : 'End call'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.callWarningRow}>
          <Ionicons name="wallet-outline" size={14} color="#C2410C" />
          <Text style={styles.callWarningText}>Balance ₹{balance.toFixed(2)} • Kundali & summary visible only during active call</Text>
        </View>
      </View>
    );
  }

  if (screen === 'chat') {
    return (
      <View style={styles.root}>
        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={() => setScreen('main')} style={styles.chatBackBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="chevron-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.chatAvatar}>
            <Text style={styles.chatAvatarText}>{astro.initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.liveTitle}>{astro.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
              <View style={styles.onlineDotSm} />
              <Text style={styles.liveSubText}>Online  •  04:12</Text>
            </View>
          </View>
          <TouchableOpacity onPress={endActiveConsultation} disabled={busy} style={styles.endPillBtn}>
            <Text style={styles.endPillText}>End</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.safetyBanner}>
          <Ionicons name="shield-outline" size={14} color={COLORS.red} style={{ marginRight: 6 }} />
          <Text style={styles.safetyBannerText}>
            Personal information should not be transferred to astrologer in any moment, strictly avoided
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          {chatMessages.length === 0 ? (
            <Text style={[styles.mutedText, { textAlign: 'center', marginTop: 20 }]}>No messages yet. Say Namaste to begin.</Text>
          ) : chatMessages.map((m) => {
            const mine = m.senderRole === 'USER';
            return (
              <View key={m.id} style={mine ? styles.msgBubbleUser : styles.msgBubbleAstro}>
                <Text style={mine ? styles.msgText : styles.msgTextDark}>{m.body}</Text>
                <Text style={mine ? styles.msgTime : styles.msgTimeDark}>
                  {m.createdAt ? new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                </Text>
              </View>
            );
          })}
          {quotations.slice(0, 1).map((q) => (
            <Card key={q.id} style={{ backgroundColor: COLORS.greenSoft, borderColor: COLORS.greenBorder }}>
              <View style={styles.cardHeaderInline}>
                <Ionicons name="receipt" size={17} color={COLORS.green} />
                <Text style={[styles.cardTitle, { color: COLORS.green }]}>Pooja Quotation</Text>
              </View>
              <Text style={styles.bodyTextStrong}>{q.poojaName} - Rs {q.amount}</Text>
              <Text style={styles.mutedText}>{q.notes || 'Sent for your confirmation.'}</Text>
              <TouchableOpacity onPress={() => shareQuotation(q.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 }}>
                <Ionicons name="logo-whatsapp" size={15} color={COLORS.green} />
                <Text style={{ color: COLORS.green, fontWeight: '800', fontSize: 13 }}>View on WhatsApp</Text>
              </TouchableOpacity>
            </Card>
          ))}
        </ScrollView>
        <View style={styles.chatInputRow}>
          <TextInput value={chatInput} onChangeText={setChatInput} placeholder="Type your message..." style={styles.chatInput} placeholderTextColor={COLORS.muted} />
          <TouchableOpacity onPress={sendChat} disabled={busy || !chatInput.trim()} style={styles.sendBtn} activeOpacity={0.85}>
            <Ionicons name="send" size={17} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (screen === 'callEnded') {
    return (
      <ScrollView contentContainerStyle={[styles.formContainer, { padding: 14, paddingTop: 20, paddingBottom: 18, justifyContent: 'center' }]}>
        <View style={[styles.successCircle, { width: 48, height: 48, borderRadius: 24, marginBottom: 8 }]}>
          <Ionicons name="checkmark" size={24} color={COLORS.green} />
        </View>
        <Text style={[styles.pageTitle, { fontSize: 19, textAlign: 'center', marginBottom: 1 }]}>{astro.name}</Text>
        <Text style={[styles.mutedText, { fontSize: 12, textAlign: 'center', marginTop: 0 }]}>
          Consultation ended • {settlement?.minutes ?? 1} min • Charged Rs {(settlement?.total ?? 0).toFixed(2)}
        </Text>

        <Card style={{ marginTop: 12, padding: 13, marginBottom: 10 }}>
          <Text style={[styles.cardTitle, { fontSize: 15, textAlign: 'center' }]}>How was your consultation?</Text>
          <View style={[styles.starRow, { marginVertical: 10, gap: 8 }]}>
            {[1, 2, 3, 4, 5].map((s) => (
              <TouchableOpacity key={s} onPress={() => setRating(s)} hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}>
                <Ionicons
                  name={rating >= s ? 'star' : 'star-outline'}
                  size={30}
                  color={rating >= s ? COLORS.goldBright : COLORS.borderStrong}
                />
              </TouchableOpacity>
            ))}
          </View>
          <View style={[styles.chipRow, { justifyContent: 'center', gap: 6, marginVertical: 4 }]}>
            {['Accurate', 'Clear', 'Helpful', 'Too short'].map((c) => (
              <View key={c} style={[styles.chip, { paddingHorizontal: 10, paddingVertical: 4 }]}><Text style={[styles.chipText, { fontSize: 11 }]}>{c}</Text></View>
            ))}
          </View>
          <TextInput
            value={reviewNote}
            onChangeText={setReviewNote}
            placeholder="Share a quick note (optional)"
            style={[styles.textArea, { height: 58, padding: 10, marginTop: 8, fontSize: 13 }]}
            multiline
            placeholderTextColor={COLORS.muted}
          />
          <TouchableOpacity onPress={submitRating} disabled={busy} style={[styles.primaryBtn, { marginTop: 10, minHeight: 42, paddingVertical: 10 }]} activeOpacity={0.85}>
            <Text style={[styles.primaryBtnText, { fontSize: 14 }]}>{busy ? 'Submitting...' : 'Submit'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setScreen('main'); setTab('History'); }} style={{ marginTop: 6, alignItems: 'center', padding: 4 }}>
            <Text style={{ color: COLORS.muted, fontWeight: '700', fontSize: 12 }}>Skip</Text>
          </TouchableOpacity>
        </Card>

      </ScrollView>
    );
  }

  if ((screen as string) === 'terms') {
    return <TermsPrivacyScreen onBack={() => setScreen('main' as any)} />;
  }

  if (screen === 'wallet') {
    const gst = Math.round(rechargeAmt * 0.18);
    const total = rechargeAmt + gst;
    return (
      <View style={styles.root}>
        <TopBar title="Wallet" onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={[styles.scroll, { padding: 12, paddingBottom: 24 }]}>
          <View style={styles.walletHero}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={styles.walletLabel}>AVAILABLE BALANCE</Text>
                <Text style={styles.walletAmount}>₹{balance.toFixed(2)}</Text>
              </View>
              <View style={styles.walletHeroIcon}>
                <Ionicons name="wallet" size={20} color={COLORS.primary} />
              </View>
            </View>
          </View>

          <Text style={[styles.sectionTitle, { fontSize: 14, marginBottom: 4 }]}>Quick Recharge</Text>
          <View style={[styles.chipRow, { marginVertical: 4 }]}>
            {[100, 200, 500, 1000].map((amt) => (
              <TouchableOpacity
                key={amt}
                onPress={() => setRechargeAmt(amt)}
                style={[styles.amtChip, rechargeAmt === amt && styles.amtChipActive]}
                activeOpacity={0.8}
              >
                <Text style={[styles.amtChipText, rechargeAmt === amt && styles.amtChipTextActive]}>₹{amt}</Text>
                {amt === 200 ? <Text style={[styles.popularTag, rechargeAmt === amt && { color: COLORS.primarySoft }]}>Popular</Text> : null}
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 6, marginBottom: 4 }]}>Custom amount</Text>
          <View style={[styles.inputWrap, { minHeight: 38 }]}>
            <Text style={[styles.inputIcon, { fontWeight: '800', color: COLORS.muted, fontSize: 14 }]}>₹</Text>
            <TextInput
              value={String(rechargeAmt)}
              onChangeText={(v) => setRechargeAmt(Number(v) || 0)}
              keyboardType="number-pad"
              style={[styles.inputInner, { paddingVertical: 6, fontSize: 14 }]}
            />
          </View>

          <Card style={{ marginTop: 8, padding: 10, marginBottom: 6 }}>
            <View style={styles.summaryRow}><Text style={styles.mutedText}>Recharge</Text><Text style={styles.bodyTextStrong}>₹{rechargeAmt}.00</Text></View>
            <View style={styles.summaryRow}><Text style={styles.mutedText}>GST (18%)</Text><Text style={styles.bodyTextStrong}>₹{gst}.00</Text></View>
            <View style={[styles.divider, { marginVertical: 6 }]} />
            <View style={styles.summaryRow}><Text style={styles.cardTitle}>Total payable</Text><Text style={[styles.cardTitle, { color: COLORS.primary }]}>₹{total}.00</Text></View>
          </Card>

          <View style={[styles.chipRow, { marginVertical: 4 }]}>
            {['UPI', 'Card', 'Netbanking'].map((m) => (
              <View key={m} style={styles.payChip}>
                <Ionicons name={m === 'UPI' ? 'flash-outline' : m === 'Card' ? 'card-outline' : 'business-outline'} size={13} color={COLORS.obsidian} />
                <Text style={[styles.chipText, { fontSize: 11 }]}>{m}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity onPress={rechargeWallet} disabled={busy} style={[styles.primaryBtn, { marginTop: 6, paddingVertical: 11, minHeight: 42 }]} activeOpacity={0.85}>
            <Ionicons name="lock-closed" size={15} color={COLORS.white} />
            <Text style={[styles.primaryBtnText, { fontSize: 14 }]}>{busy ? 'Processing...' : `Pay & recharge  ₹${total}`}</Text>
          </TouchableOpacity>

          <Text style={[styles.sectionTitle, { fontSize: 13, marginTop: 10, marginBottom: 4 }]}>{t.wallet.transactions}</Text>
          <Card style={{ paddingVertical: 2, paddingHorizontal: 10, marginBottom: 8 }}>
            {transactions.length === 0 ? (
              <Text style={[styles.mutedText, { paddingVertical: 10 }]}>No transactions yet.</Text>
            ) : transactions.slice(0, 10).map((tx, idx, arr) => {
              const positive = tx.direction === 'CREDIT' || Number(tx.amount) > 0;
              return (
                <View
                  key={tx.id}
                  style={[
                    { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
                    idx < Math.min(arr.length, 10) - 1 && { borderBottomWidth: 1, borderBottomColor: COLORS.border },
                  ]}
                >
                  <IconBadge
                    name={positive ? 'arrow-down' : 'arrow-up'}
                    color={positive ? COLORS.green : COLORS.red}
                    bg={positive ? COLORS.greenSoft : COLORS.redSoft}
                    size={28}
                    iconSize={13}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.bodyTextStrong, { fontSize: 12, marginTop: 0 }]}>{String(tx.description || tx.type || 'Wallet transaction')}</Text>
                    <Text style={[styles.mutedText, { fontSize: 10, marginTop: 0 }]}>{formatDate(tx.createdAt)} • {String(tx.status || 'Success')}</Text>
                  </View>
                  <Text style={{ color: positive ? COLORS.green : COLORS.red, fontWeight: '800', fontSize: 12 }}>
                    {positive ? '+' : '-'}₹{Number(tx.totalPaid ?? tx.amount ?? 0).toFixed(2)}
                  </Text>
                </View>
              );
            })}
          </Card>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'remedies') {
    return (
      <View style={styles.root}>
        <TopBar title="Remedies & Pooja" badge={`Rs ${balance}`} rightText="Wallet" onRightPress={() => setScreen('wallet')} onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={[styles.segmentRow, { padding: 3 }]}>
            {(['Free remedies', 'Pooja quotations'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setRemedyTab(t)}
                style={[styles.segmentBtn, { paddingVertical: 7 }, remedyTab === t && styles.segmentBtnActive]}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentText, remedyTab === t && styles.segmentTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {remedyTab === 'Pooja quotations' ? (
            quotations.length === 0 ? (
              <Text style={[styles.mutedText, { marginTop: 16, textAlign: 'center' }]}>No pooja quotations yet.</Text>
            ) : quotations.map((q) => (
              <Card key={q.id} style={{ marginTop: 10, padding: 12 }}>
                <View style={styles.quoteTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.mutedText, { fontSize: 11, marginTop: 0 }]}>Suggested by {String(field(q.astrologer, 'name') || 'your astrologer')}</Text>
                    <Text style={[styles.cardTitle, { fontSize: 15, marginTop: 1 }]}>{q.poojaName}</Text>
                  </View>
                  <View style={[styles.statusBadgeGold, { paddingHorizontal: 8, paddingVertical: 3 }]}>
                    <Text style={[styles.statusBadgeGoldText, { fontSize: 10 }]}>{String(q.status || 'QUOTE')}</Text>
                  </View>
                </View>
                <View style={[styles.quoteMetaBox, { padding: 8, marginTop: 8 }]}>
                  <View style={styles.summaryRow}><Text style={styles.mutedText}>Quotation</Text><Text style={[styles.bodyTextStrong, { color: COLORS.primary }]}>₹{q.amount}</Text></View>
                  <View style={[styles.summaryRow, { marginTop: 2 }]}><Text style={styles.mutedText}>Quote ID</Text><Text style={styles.bodyTextStrong}>{String(q.quoteCode || q.id)}</Text></View>
                </View>
                {q.notes ? <Text style={[styles.mutedText, { fontSize: 11, marginTop: 6, lineHeight: 15 }]}>{q.notes}</Text> : null}
                <View style={[styles.btnRow, { marginTop: 8 }]}>
                  <TouchableOpacity onPress={() => payQuotation(q.id)} disabled={busy || q.status === 'PAID'} style={[styles.halfBtn, styles.callActionBtn, { minHeight: 36, paddingVertical: 7 }]} activeOpacity={0.85}>
                    <Text style={[styles.callActionText, { fontSize: 12 }]}>{q.status === 'PAID' ? 'Paid' : 'Pay & confirm'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => shareQuotation(q.id)} style={[styles.halfBtn, styles.whatsappBtn, { minHeight: 36, paddingVertical: 7 }]} activeOpacity={0.85}>
                    <Ionicons name="logo-whatsapp" size={14} color={COLORS.white} />
                    <Text style={[styles.callActionText, { fontSize: 12 }]}>WhatsApp</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))
          ) : (
            <View style={{ marginTop: 10 }}>
              {freeRemedies.map((r) => (
                <Card key={r.id} style={{ padding: 10, marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <IconBadge name="flame-outline" size={32} iconSize={15} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.mutedText, { fontSize: 10, marginTop: 0 }]}>{String(r.type || 'FREE REMEDY')}</Text>
                      <Text style={[styles.cardTitle, { fontSize: 13 }]}>{String(r.title || 'Remedy')}</Text>
                      <Text style={[styles.mutedText, { fontSize: 11, marginTop: 1, lineHeight: 15 }]}>{String(r.description || '')}</Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  const visibleHistory = history.filter((c) => {
    if (historyFilter === 'Calls') return String(c.mode) === 'AUDIO' || String(c.mode) === 'VIDEO';
    if (historyFilter === 'Chat') return String(c.mode) === 'CHAT';
    return true;
  });

  return (
    <View style={styles.root}>
      <TopBar
        title="AstroConnect"
        badge={`Rs ${balance}`}
        rightText="Wallet"
        onRightPress={() => setScreen('wallet')}
      />
      <ScrollView contentContainerStyle={styles.scrollWithNav}>
        {tab === 'Home' && (
          <>
            <View style={styles.greetingBlock}>
              <Text style={styles.pageTitle}>{t.home.greeting}, {fullName.split(' ')[0]}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Ionicons name="sunny-outline" size={14} color={COLORS.primary} />
              <Text style={styles.mutedText}>{daily?.date || new Date().toISOString().slice(0, 10)}  •  Shukla Dashami, Margashirsha</Text>
            </View>
          </View>

            <View style={styles.offerHero}>
              <View style={styles.offerHeroTop}>
                <View style={styles.offerTag}>
                  <Ionicons name="sparkles" size={11} color={COLORS.obsidian} />
                  <Text style={styles.offerTagText}>SPECIAL OFFER</Text>
                </View>
              </View>
              <Text style={styles.offerHeroTitle}>{offers[0]?.title || 'First consultation at a special price'}</Text>
              <Text style={styles.offerHeroSub}>{offers[0]?.description || 'Connect instantly with verified Vedic astrologers'}</Text>
              <TouchableOpacity onPress={() => setTab('Consult')} style={styles.offerHeroBtn} activeOpacity={0.85}>
                <Text style={styles.offerHeroBtnText}>Claim now</Text>
                <Ionicons name="arrow-forward" size={15} color={COLORS.white} />
              </TouchableOpacity>
            </View>

            {/* Quick Action Tiles with Vector Icons */}
            <View style={styles.quickRow}>
              {[
                { label: 'Call', action: 'Consult', icon: 'call' as const, color: COLORS.green, bg: COLORS.greenSoft },
                { label: 'Chat', action: 'Consult', icon: 'chatbubbles' as const, color: COLORS.primary, bg: COLORS.primarySoft },
                { label: t.home.kundali, action: 'Kundali', icon: 'planet' as const, color: '#7C3AED', bg: '#F3E8FF' },
                { label: 'Remedies', action: 'Remedies', icon: 'flame' as const, color: '#C2410C', bg: '#FFEDD5' },
              ].map((q) => (
                <TouchableOpacity
                  key={q.label}
                  onPress={() => q.action === 'Consult' ? setTab('Consult') : q.action === 'Kundali' ? setTab('Kundali') : setScreen('remedies')}
                  style={styles.quickBtn}
                  activeOpacity={0.8}
                >
                  <View style={[styles.quickIconCircle, { backgroundColor: q.bg }]}>
                    <Ionicons name={q.icon} size={20} color={q.color} />
                  </View>
                  <Text style={styles.quickBtnText}>{q.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>{t.home.topAstrologers}</Text>
              <TouchableOpacity onPress={() => setTab('Consult')}>
                <Text style={styles.seeAllText}>{t.home.viewAll}</Text>
              </TouchableOpacity>
            </View>

            {astroList.slice(0, 2).map((a) => (
              <Card key={a.id} style={{ padding: 10, marginBottom: 8 }}>
                <TouchableOpacity onPress={() => openAstroProfile(a.id)} activeOpacity={0.8}>
                  <View style={styles.astroRow}>
                    <View style={[styles.astroAvatar, { width: 38, height: 38, borderRadius: 19 }]}>
                      <Text style={[styles.astroAvatarText, { fontSize: 13 }]}>{a.initials}</Text>
                      {a.online ? <View style={styles.onlineDot} /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { fontSize: 14 }]} numberOfLines={1}>{a.name}</Text>
                      <Text style={[styles.mutedText, { fontSize: 11, marginTop: 1 }]} numberOfLines={1}>
                        {a.lang} • {a.exp} • ★ {a.rating}
                      </Text>
                    </View>
                    <Text style={styles.rateText}>₹{a.rate}/m</Text>
                  </View>
                </TouchableOpacity>
                <View style={styles.astroMiniActionRow}>
                  <TouchableOpacity onPress={() => startConsultation('AUDIO', a.id)} style={styles.astroPillCall} activeOpacity={0.85}>
                    <Ionicons name="call" size={12} color={COLORS.white} />
                    <Text style={styles.astroPillCallText}>{t.consultation.call}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => startConsultation('CHAT', a.id)} style={styles.astroPillChat} activeOpacity={0.8}>
                    <Ionicons name="chatbubble-ellipses-outline" size={12} color={COLORS.obsidian} />
                    <Text style={styles.astroPillChatText}>{t.consultation.chat}</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </>
        )}

        {tab === 'Consult' && (
          <>
            <Text style={styles.pageTitle}>{t.tabs.astrologers}</Text>
            <View style={[styles.inputWrap, { marginBottom: 6, backgroundColor: COLORS.card, minHeight: 38 }]}>
              <Ionicons name="search-outline" size={16} color={COLORS.muted} style={styles.inputIcon} />
              <TextInput
                value={consultSearch}
                onChangeText={setConsultSearch}
                placeholder="Search astrologer, skill, or language"
                style={[styles.inputInner, { paddingVertical: 6, fontSize: 13 }]}
                placeholderTextColor={COLORS.muted}
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 4 }}>
              <TouchableOpacity
                onPress={() => {
                  const nextX = Math.max(0, consultFilterScrollX.current - 140);
                  consultFilterScrollRef.current?.scrollTo({ x: nextX, animated: true });
                }}
                style={{ padding: 4 }}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-back" size={16} color={COLORS.obsidian} />
              </TouchableOpacity>
              <ScrollView
                ref={consultFilterScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                onScroll={(e) => {
                  consultFilterScrollX.current = e.nativeEvent.contentOffset.x;
                }}
                scrollEventThrottle={16}
                contentContainerStyle={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}
                style={{ flex: 1 }}
              >
                {['All', 'Online now', 'Career', 'Marriage', 'Health', 'Finance', 'Shani'].map((f) => (
                  <TouchableOpacity
                    key={f}
                    onPress={() => setConsultFilter(f)}
                    style={[
                      styles.chip,
                      { paddingHorizontal: 9, paddingVertical: 4 },
                      consultFilter === f && styles.chipActive,
                    ]}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.chipText, { fontSize: 11 }, consultFilter === f && styles.chipTextActive]}>{f}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                onPress={() => {
                  const nextX = consultFilterScrollX.current + 140;
                  consultFilterScrollRef.current?.scrollTo({ x: nextX, animated: true });
                }}
                style={{ padding: 4 }}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-forward" size={16} color={COLORS.obsidian} />
              </TouchableOpacity>
            </View>
            {astroList.filter((a) => {
              const q = consultSearch.trim().toLowerCase();
              const matchesSearch =
                !q ||
                a.name.toLowerCase().includes(q) ||
                a.lang.toLowerCase().includes(q) ||
                a.skills.some((s) => s.toLowerCase().includes(q));
              if (!matchesSearch) return false;
              if (consultFilter === 'All') return true;
              if (consultFilter === 'Online now') return a.online;
              return a.skills.some((s) => s.toLowerCase().includes(consultFilter.toLowerCase()));
            }).map((a, idx) => (
              <Card key={a.id} style={{ padding: 10, marginBottom: 8 }}>
                <TouchableOpacity onPress={() => openAstroProfile(a.id)} activeOpacity={0.8}>
                  <View style={styles.astroRow}>
                    <View style={[styles.astroAvatar, { width: 38, height: 38, borderRadius: 19 }]}>
                      <Text style={[styles.astroAvatarText, { fontSize: 13 }]}>{a.initials}</Text>
                      {a.online ? <View style={styles.onlineDot} /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <Text style={[styles.cardTitle, { flex: 1, fontSize: 14 }]} numberOfLines={1}>#{idx + 1} {a.name}</Text>
                        <TouchableOpacity
                          onPress={() =>
                            setFollowedIds((prev) =>
                              prev.includes(a.id) ? prev.filter((id) => id !== a.id) : [...prev, a.id],
                            )
                          }
                          style={[
                            styles.statusBadgeGold,
                            { paddingHorizontal: 8, paddingVertical: 3, flexDirection: 'row', alignItems: 'center', gap: 4 },
                            followedIds.includes(a.id) && { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
                          ]}
                          activeOpacity={0.75}
                        >
                          <Ionicons
                            name={followedIds.includes(a.id) ? 'heart' : 'heart-outline'}
                            size={11}
                            color={followedIds.includes(a.id) ? COLORS.white : COLORS.primaryDark}
                          />
                          <Text
                            style={[
                              styles.statusBadgeGoldText,
                              { fontSize: 10 },
                              followedIds.includes(a.id) && { color: COLORS.white },
                            ]}
                          >
                            {followedIds.includes(a.id) ? t.astrologer.following : t.astrologer.follow}
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={[styles.mutedText, { fontSize: 11, marginTop: 1 }]} numberOfLines={1}>
                        {a.lang} • {a.exp} • ★ {a.rating} • {a.calls}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
                <View style={styles.astroMiniActionRow}>
                  <Text style={styles.rateInline}>₹{a.rate}/min</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity onPress={() => startConsultation('AUDIO', a.id)} style={styles.astroPillCall} activeOpacity={0.85}>
                      <Ionicons name="call" size={12} color={COLORS.white} />
                      <Text style={styles.astroPillCallText}>{t.consultation.call}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => startConsultation('CHAT', a.id)} style={styles.astroPillChat} activeOpacity={0.8}>
                      <Ionicons name="chatbubble-ellipses-outline" size={12} color={COLORS.obsidian} />
                      <Text style={styles.astroPillChatText}>{t.consultation.chat}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            ))}
          </>
        )}

        {tab === 'Kundali' && (
          <>
            <Text style={[styles.pageTitle, { marginBottom: 6 }]}>{t.home.kundali}</Text>

            {/* Compact Privacy Shield Banner */}
            <View style={styles.kundaliLockCard}>
              <View style={styles.kundaliLockIcon}>
                <Ionicons name="lock-closed" size={16} color={COLORS.white} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.kundaliLockTitle}>Kundali & charts available during consultation</Text>
                <Text style={styles.kundaliLockSub}>
                  Shown only during a live call/chat for privacy.
                </Text>
              </View>
            </View>

            {/* Structured Birth Details Card */}
            <Card style={{ padding: 11, marginBottom: 8 }}>
              <View style={[styles.sectionHeaderRow, { marginBottom: 6, marginTop: 0 }]}>
                <Text style={styles.cardTitle}>{t.kundali.birthDetails}</Text>
                <TouchableOpacity onPress={() => setScreen('birth')} style={styles.editPill}>
                  <Ionicons name="create-outline" size={12} color={COLORS.primaryDark} />
                  <Text style={styles.editPillText}>Edit</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.detailRow}>
                <IconBadge name="person-outline" size={28} iconSize={13} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailLabel}>Full Name</Text>
                  <Text style={styles.detailValue}>{fullName}</Text>
                </View>
              </View>

              <View style={styles.detailGridRow}>
                <View style={[styles.detailRow, { flex: 1, marginTop: 6 }]}>
                  <IconBadge name="calendar-outline" size={28} iconSize={13} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailLabel}>DOB</Text>
                    <Text style={styles.detailValue}>{dob}</Text>
                  </View>
                </View>
                <View style={[styles.detailRow, { flex: 1, marginTop: 6 }]}>
                  <IconBadge name="time-outline" size={28} iconSize={13} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailLabel}>TOB</Text>
                    <Text style={styles.detailValue}>{tob}</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.detailRow, { marginTop: 6 }]}>
                <IconBadge name="location-outline" size={28} iconSize={13} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailLabel}>Place of Birth</Text>
                  <Text style={styles.detailValue} numberOfLines={1}>{pob}</Text>
                </View>
              </View>

              <View style={[styles.divider, { marginVertical: 8 }]} />

              <Text style={[styles.detailLabel, { marginBottom: 5 }]}>CHART SUMMARY (Preview)</Text>
              <View style={styles.kundaliPillRow}>
                <View style={styles.kundaliPill}>
                  <Ionicons name="sunny-outline" size={12} color={COLORS.primary} />
                  <Text style={styles.kundaliPillLabel}>Lagna</Text>
                  <Text style={styles.kundaliPillVal}>{String(kundali?.lagna || kundali?.ascendant || '-')}</Text>
                </View>
                <View style={styles.kundaliPill}>
                  <Ionicons name="moon-outline" size={12} color={COLORS.primary} />
                  <Text style={styles.kundaliPillLabel}>Moon</Text>
                  <Text style={styles.kundaliPillVal}>{String(kundali?.moonSign || '-')}</Text>
                </View>
                <View style={styles.kundaliPill}>
                  <Ionicons name="planet-outline" size={12} color={COLORS.primary} />
                  <Text style={styles.kundaliPillLabel}>Nakshatra</Text>
                  <Text style={styles.kundaliPillVal}>{String(kundali?.nakshatra || '-')}</Text>
                </View>
              </View>
            </Card>

            <TouchableOpacity onPress={() => setTab('Consult')} style={[styles.primaryBtn, { marginTop: 4, paddingVertical: 11, minHeight: 42 }]} activeOpacity={0.85}>
              <Ionicons name="call" size={15} color={COLORS.white} />
              <Text style={[styles.primaryBtnText, { fontSize: 13 }]}>Consult astrologer to view Kundali</Text>
            </TouchableOpacity>
          </>
        )}

        {tab === 'History' && (
          <>
            <Text style={styles.pageTitle}>{t.tabs.consultations}</Text>
            <View style={styles.chipRow}>
              {(['All', 'Calls', 'Chat', 'Followed'] as const).map((f) => (
                <TouchableOpacity key={f} onPress={() => setHistoryFilter(f as any)} style={[styles.chip, historyFilter === f && styles.chipActive]} activeOpacity={0.75}>
                  <Text style={[styles.chipText, historyFilter === f && styles.chipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {(historyFilter as string) === 'Followed' ? (
              followedIds.length === 0 ? (
                <Text style={[styles.mutedText, { marginTop: 16, textAlign: 'center' }]}>No followed astrologers yet.</Text>
              ) : (
                astroList
                  .filter((a) => followedIds.includes(a.id))
                  .map((a) => (
                    <Card key={a.id} style={{ padding: 10, marginBottom: 8 }}>
                      <View style={styles.quoteTopRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardTitle}>{a.name}</Text>
                          <Text style={[styles.mutedText, { fontSize: 11, marginTop: 0 }]}>
                            {(a as any).specialities?.[0] ?? (a as any).speciality ?? 'Astrology'} • Rs {a.rate}/min
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setFollowedIds((prev) => prev.filter((id) => id !== a.id))}
                          style={[styles.chip, { borderColor: COLORS.primary }]}
                          activeOpacity={0.75}
                        >
                          <Text style={styles.chipText}>{t.astrologer.unfollow}</Text>
                        </TouchableOpacity>
                      </View>
                    </Card>
                  ))
              )
            ) : visibleHistory.length === 0 ? (
              <Text style={[styles.mutedText, { marginTop: 16, textAlign: 'center' }]}>No consultations yet.</Text>
            ) : visibleHistory.map((c) => (
              <Card key={c.id} style={{ padding: 10, marginBottom: 8 }}>
                <View style={styles.quoteTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{String(c.astrologerName || 'Astrologer')}</Text>
                    <Text style={[styles.mutedText, { fontSize: 11, marginTop: 0 }]}>
                      {String(c.mode === 'CHAT' ? 'Chat' : 'Call')} • {formatDate(c.createdAt)} • {Math.round(Number(c.durationSeconds || 0) / 60)} min • {String(c.topic || 'General')}
                    </Text>
                  </View>
                  <View style={[c.status === 'COMPLETED' ? styles.statusBadgeGreen : styles.statusBadgeGold, { paddingVertical: 2, paddingHorizontal: 8 }]}>
                    <Text style={[c.status === 'COMPLETED' ? styles.statusBadgeGreenText : styles.statusBadgeGoldText, { fontSize: 10 }]}>
                      {String(c.status || '')}
                    </Text>
                  </View>
                </View>
                {c.astrologerNotes ? <Text style={styles.historyMeta} numberOfLines={1}><Text style={styles.historyMetaBold}>Remedy: </Text>{String(c.astrologerNotes)}</Text> : null}
                {c.totalPaid ? <Text style={styles.historyMeta} numberOfLines={1}><Text style={styles.historyMetaBold}>Charged: </Text>Rs {Number(c.totalPaid).toFixed(2)}</Text> : null}
                <View style={[styles.btnRow, { marginTop: 6 }]}>
                  <TouchableOpacity onPress={() => setScreen('remedies')} style={[styles.halfBtn, styles.chatMiniBtn, { minHeight: 32, paddingVertical: 5 }]} activeOpacity={0.8}>
                    <Ionicons name="logo-whatsapp" size={13} color={COLORS.green} />
                    <Text style={[styles.chatActionText, { fontSize: 12 }]}>WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setTab('Consult')} style={[styles.halfBtn, styles.callMiniBtn, { backgroundColor: COLORS.primary, minHeight: 32, paddingVertical: 5 }]} activeOpacity={0.85}>
                    <Ionicons name="refresh" size={13} color={COLORS.white} />
                    <Text style={[styles.callActionText, { fontSize: 12 }]}>Consult again</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </>
        )}

        {tab === 'Profile' && (
          <>
            <Text style={[styles.pageTitle, { marginBottom: 6 }]}>{t.tabs.profile}</Text>
            <Card style={[styles.heroAstroCard, { padding: 11, marginBottom: 8 }]}>
              <View style={styles.astroHeaderRow}>
                <View style={[styles.astroAvatarLg, { width: 46, height: 46, borderRadius: 23 }]}>
                  <Text style={[styles.astroAvatarLgText, { fontSize: 16 }]}>{fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.heroAstroName, { fontSize: 16 }]}>{fullName}</Text>
                  <Text style={[styles.heroAstroMeta, { fontSize: 11, marginTop: 1 }]}>+91 {String(profile?.mobile || '')}</Text>
                  <Text style={[styles.heroAstroMeta, { fontSize: 11, marginTop: 1 }]}>{String(kundali?.lagna || '-')} • {String(kundali?.moonSign || '-')} • {dob}</Text>
                </View>
                <TouchableOpacity onPress={() => setScreen('birth')} style={styles.profileEditPill} activeOpacity={0.8}>
                  <Ionicons name="create-outline" size={13} color="#78350F" />
                  <Text style={styles.profileEditPillText}>Edit</Text>
                </TouchableOpacity>
              </View>
            </Card>

            <Card style={{ paddingVertical: 2, paddingHorizontal: 11, marginBottom: 8 }}>
              {[
                { label: t.tabs.wallet, value: `Rs ${balance}`, icon: 'wallet-outline' as const, onPress: () => setScreen('wallet') },
                { label: t.tabs.consultations, icon: 'time-outline' as const, onPress: () => setTab('History') },
                { label: t.auth.selectLanguage, value: LANGUAGE_LABELS[language], icon: 'globe-outline' as const, onPress: () => { setPendingLanguage(language); setShowLanguageModal(true); } },
                { label: t.profile.helpSupport, icon: 'help-circle-outline' as const, onPress: () => supportService.getConfig('USER').then((cfg) => Alert.alert(t.profile.helpSupport, `Email: ${cfg.email}\nPhone: ${cfg.phone}\nResponse SLA: ${cfg.responseSla} hrs`)).catch((e) => showError(e)) },
                { label: t.profile.termsPrivacy, icon: 'document-text-outline' as const, onPress: () => setScreen('terms' as any) },
              ].map((m, idx, arr) => (
                <TouchableOpacity
                  key={m.label}
                  onPress={m.onPress}
                  disabled={!m.onPress}
                  style={[styles.menuRow, idx === arr.length - 1 && { borderBottomWidth: 0 }]}
                  activeOpacity={0.7}
                >
                  <IconBadge name={m.icon} size={28} iconSize={13} />
                  <Text style={[styles.menuLabel, { flex: 1 }]}>{m.label}</Text>
                  {m.value ? <Text style={styles.menuValue}>{m.value}</Text> : null}
                  <Ionicons name="chevron-forward" size={14} color={COLORS.muted} />
                </TouchableOpacity>
              ))}
            </Card>

            <Modal
              visible={showLanguageModal}
              transparent
              animationType="fade"
              onRequestClose={() => setShowLanguageModal(false)}
            >
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
                <View style={{ backgroundColor: '#FFFDF7', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#EFE3C8' }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.obsidian, marginBottom: 12 }}>
                    {t.auth.selectLanguage}
                  </Text>
                  {(['en', 'te', 'hi'] as SupportedLanguage[]).map((lang) => {
                    const selected = pendingLanguage === lang;
                    return (
                      <TouchableOpacity
                        key={lang}
                        onPress={() => setPendingLanguage(lang)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingVertical: 12,
                          paddingHorizontal: 14,
                          borderRadius: 10,
                          marginBottom: 8,
                          backgroundColor: selected ? '#FFF3D6' : '#FFFFFF',
                          borderWidth: 1,
                          borderColor: selected ? COLORS.primary : '#EFE3C8',
                        }}
                        activeOpacity={0.75}
                      >
                        <Text style={{ fontSize: 15, fontWeight: selected ? '700' : '500', color: COLORS.obsidian }}>
                          {LANGUAGE_LABELS[lang]}
                        </Text>
                        {selected && <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />}
                      </TouchableOpacity>
                    );
                  })}
                  <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                    <TouchableOpacity
                      onPress={() => setShowLanguageModal(false)}
                      style={{ paddingVertical: 8, paddingHorizontal: 14 }}
                    >
                      <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.muted }}>{t.common.cancel}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setLanguage(pendingLanguage);
                        setShowLanguageModal(false);
                        userService.patchPreferences({ language: pendingLanguage }).catch(() => undefined);
                      }}
                      style={{
                        paddingVertical: 8,
                        paddingHorizontal: 18,
                        borderRadius: 8,
                        backgroundColor: COLORS.primary,
                      }}
                    >
                      <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.white }}>Apply</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>

            <TouchableOpacity onPress={onLogout} style={styles.logoutBtn} activeOpacity={0.85}>
              <Ionicons name="log-out-outline" size={16} color={COLORS.red} />
              <Text style={styles.logoutBtnText}>{t.auth.logout}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
      <BottomNav
        tabs={['Home', 'Consult', 'Kundali', 'History', 'Profile']}
        labels={{
          Home: t.tabs.home,
          Consult: t.tabs.astrologers,
          Kundali: t.home.kundali,
          History: t.tabs.consultations,
          Profile: t.tabs.profile,
        }}
        active={tab}
        onSelect={(nextTab) => setTab(nextTab)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 16, paddingBottom: 32 },
  scrollWithNav: { padding: 14, paddingBottom: 20 },
  formContainer: { flexGrow: 1, backgroundColor: COLORS.bg, padding: 20, paddingTop: 28, paddingBottom: 28 },
  formHeaderBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
  centerContainerDark: { flex: 1, backgroundColor: '#FFF6E5', justifyContent: 'center', alignItems: 'center', padding: 20 },
  greetingBlock: { marginBottom: 8 },
  pageTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 2, letterSpacing: -0.3 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  seeAllText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  bodyText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, lineHeight: 19 },
  bodyTextStrong: { fontSize: 13, color: COLORS.text, fontWeight: '700', marginTop: 2 },
  mutedText: { fontSize: 12, color: COLORS.muted, marginTop: 2, lineHeight: 18 },
  helperText: { fontSize: 12, color: COLORS.primary, fontWeight: '600', marginTop: 4, marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginTop: 12, marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  inputIcon: { marginRight: 8 },
  inputInner: { flex: 1, minWidth: 0, fontSize: 14, color: COLORS.text, paddingVertical: 10 },
  textArea: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    padding: 12,
    height: 88,
    textAlignVertical: 'top',
    color: COLORS.text,
    marginTop: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    minHeight: 52,
    ...SHADOWS.button,
  },
  primaryBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 15, letterSpacing: 0.2 },
  goldSmallBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.sm },
  goldSmallBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 12 },
  privacyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 },
  privacyText: { fontSize: 12, color: COLORS.muted, fontWeight: '600' },

  // Hero Offer Card
  offerHero: {
    backgroundColor: '#FFE8C2',
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#F5C478',
    ...SHADOWS.card,
  },
  offerHeroTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  offerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF08A',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  offerTagText: { fontSize: 9, fontWeight: '800', color: '#78350F', letterSpacing: 0.4 },
  offerHeroTitle: { fontSize: 18, fontWeight: '800', color: '#7C2D12', letterSpacing: -0.2 },
  offerHeroSub: { fontSize: 12, color: '#92400E', marginTop: 2, marginBottom: 9 },
  offerHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: '#EA580C',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  offerHeroBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 12 },

  // Quick Tiles
  quickRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  quickBtn: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 9,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  quickIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  quickBtnText: { color: COLORS.text, fontWeight: '700', fontSize: 11 },

  // Astrologer Cards
  astroRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  astroAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.obsidian,
    borderWidth: 1.5,
    borderColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  astroAvatarText: { color: COLORS.primarySoft, fontWeight: '800', fontSize: 14 },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.green,
    borderWidth: 1.5,
    borderColor: COLORS.card,
  },
  onlineDotSm: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4ADE80' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' },
  ratingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  ratingChipText: { fontSize: 10, fontWeight: '800', color: COLORS.primaryDark },
  rateText: { fontSize: 12, fontWeight: '800', color: COLORS.obsidian, marginLeft: 'auto' },
  rateInline: { fontSize: 12, fontWeight: '800', color: COLORS.obsidian },
  astroMiniActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  astroPillCall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.green,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  astroPillCallText: { color: COLORS.white, fontWeight: '800', fontSize: 11 },
  astroPillChat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  astroPillChatText: { color: COLORS.obsidian, fontWeight: '800', fontSize: 11 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  halfBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    minHeight: 36,
  },
  callMiniBtn: { backgroundColor: COLORS.green },
  chatMiniBtn: { backgroundColor: COLORS.bgElevated, borderWidth: 1, borderColor: COLORS.borderStrong },
  callActionBtn: { backgroundColor: COLORS.primary, ...SHADOWS.button },
  chatActionBtn: { backgroundColor: COLORS.card, borderWidth: 1.5, borderColor: COLORS.borderStrong },
  whatsappBtn: { backgroundColor: COLORS.whatsapp },
  callActionText: { color: COLORS.white, fontWeight: '800', fontSize: 13 },
  chatActionText: { color: COLORS.obsidian, fontWeight: '800', fontSize: 13 },

  // Astrologer Profile Hero
  heroAstroCard: { backgroundColor: '#FFE8C2', borderColor: '#F5C478', borderWidth: 1.5, ...SHADOWS.card },
  astroHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  astroAvatarLg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  astroAvatarLgText: { color: '#7C2D12', fontWeight: '800', fontSize: 22 },
  onlineDotLg: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: COLORS.green,
    borderWidth: 2,
    borderColor: '#FFE8C2',
  },
  heroAstroName: { color: '#7C2D12', fontSize: 19, fontWeight: '800' },
  heroAstroMeta: { color: '#92400E', fontSize: 12, marginTop: 3 },
  levelBadgeDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: '#FEF08A',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    marginTop: 8,
  },
  levelBadgeDarkText: { color: '#78350F', fontSize: 11, fontWeight: '700' },
  statGrid: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  statVal: { fontSize: 17, fontWeight: '800', color: COLORS.obsidian, marginTop: 4 },
  statLabel: { fontSize: 11, color: COLORS.muted, fontWeight: '600', marginTop: 1 },
  skillPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  skillPillText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
  reviewBlock: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  reviewAuthor: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  reviewDate: { fontSize: 11, color: COLORS.muted },
  offerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    marginBottom: 4,
  },
  offerPillText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },

  // Chips
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  chipActive: { backgroundColor: '#EA580C', borderColor: '#EA580C' },
  chipText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '700' },
  chipTextActive: { color: COLORS.white },

  // Kundali Screen
  kundaliLockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFE8C2',
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: '#F5C478',
    ...SHADOWS.card,
  },
  kundaliLockIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F59E0B',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kundaliLockTitle: { fontSize: 13, fontWeight: '800', color: '#7C2D12', lineHeight: 17 },
  kundaliLockSub: { fontSize: 11, color: '#92400E', marginTop: 2, lineHeight: 15 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  editPillText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailGridRow: { flexDirection: 'row', gap: 8 },
  detailLabel: { fontSize: 10, fontWeight: '700', color: COLORS.muted, letterSpacing: 0.3 },
  detailValue: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 1 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },
  kundaliPillRow: { flexDirection: 'row', gap: 6 },
  kundaliPill: {
    flex: 1,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.sm,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 1,
  },
  kundaliPillLabel: { fontSize: 10, fontWeight: '700', color: COLORS.muted },
  kundaliPillVal: { fontSize: 12, fontWeight: '800', color: COLORS.obsidian },

  // Call & Connecting (Luxury Light Orange & Golden Yellow)
  calcStatusCard: {
    width: '100%',
    maxWidth: 348,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.xl,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginTop: 28,
    borderWidth: 1.5,
    borderColor: '#F5C478',
    alignItems: 'center',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 5,
  },
  calcBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F5C478',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    marginBottom: 10,
  },
  calcBadgeText: { fontSize: 10, fontWeight: '800', color: '#9A3412', letterSpacing: 0.6 },
  calcTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#451A03',
    textAlign: 'center',
    lineHeight: 24,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, "Times New Roman", serif' }),
  },
  calcSub: { fontSize: 12, color: '#EA580C', fontWeight: '700', textAlign: 'center', marginTop: 6, marginBottom: 12 },
  calcTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FEF3C7',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F5C478',
  },
  calcFill: {
    height: '100%',
    backgroundColor: '#EA580C',
    borderRadius: 4,
  },
  calcMetaRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 12,
  },
  calcPctText: { fontSize: 11, fontWeight: '800', color: '#7C2D12' },
  calcTimeText: { fontSize: 11, fontWeight: '600', color: '#92400E' },
  calcChecklist: {
    width: '100%',
    backgroundColor: '#FFF9EC',
    borderWidth: 1,
    borderColor: '#F5D8A8',
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 6,
  },
  calcStepRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  calcStepText: { fontSize: 11, color: '#92400E', flex: 1 },
  calcSkipBtn: { marginTop: 12, paddingVertical: 4, paddingHorizontal: 10 },
  calcSkipText: { fontSize: 12, fontWeight: '700', color: '#C2410C' },
  connectingCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.xl,
    paddingHorizontal: 22,
    paddingVertical: 26,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#F5C478',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 6,
  },
  connectingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F5C478',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginBottom: 20,
  },
  connectingBadgeText: { fontSize: 10, fontWeight: '800', color: '#9A3412', letterSpacing: 0.7 },
  orbitRing: {
    width: 122,
    height: 122,
    borderRadius: 61,
    borderWidth: 2,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFE8C2',
    marginBottom: 16,
  },
  orbitInner: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: '#FFE8C2',
    borderWidth: 2,
    borderColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  orbitAvatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#FFFDF7',
    borderWidth: 2.5,
    borderColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  orbitInitials: { fontSize: 30, fontWeight: '800', color: '#7C2D12' },
  darkHeroTitle: { color: '#451A03', fontSize: 22, fontWeight: '800', textAlign: 'center', letterSpacing: -0.3 },
  darkMuted: { color: '#92400E', fontSize: 12, fontWeight: '600', textAlign: 'center', marginBottom: 3 },
  balanceOkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    marginTop: 14,
  },
  balanceOkText: { color: '#15803D', fontSize: 12, fontWeight: '800' },
  cancelCallPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F5C478',
  },
  cancelCallText: { color: '#92400E', fontWeight: '700', fontSize: 13 },
  callContainer: {
    flex: 1,
    backgroundColor: '#FFF6E5',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 22,
  },
  lowBalBanner: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#F5C478',
    padding: 10,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  lowBalText: { color: '#9A3412', fontWeight: '700', fontSize: 11, flex: 1, marginRight: 8 },
  callName: { color: '#451A03', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  callTimer: { color: '#EA580C', fontSize: 40, fontWeight: '800', marginTop: 10, marginBottom: 2, letterSpacing: 1 },
  callOffer: { color: '#92400E', fontSize: 12, fontWeight: '600', marginBottom: 18 },
  callControlsRow: { flexDirection: 'row', gap: 24, marginBottom: 22 },
  callCtrlItem: { alignItems: 'center', gap: 6 },
  callCtrlCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFFDF7',
    borderWidth: 1.5,
    borderColor: '#F5C478',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  callCtrlLabel: { color: '#78350F', fontSize: 11, fontWeight: '700' },
  endCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.red,
    paddingVertical: 13,
    borderRadius: RADIUS.pill,
    width: '100%',
    ...SHADOWS.elevated,
  },
  endCallText: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
  callWarningRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  callWarningText: { color: '#C2410C', fontSize: 12, fontWeight: '700' },

  // Chat
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 42,
    paddingHorizontal: 14,
    paddingBottom: 12,
    backgroundColor: COLORS.obsidian,
  },
  chatBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.obsidianSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2B241E',
    borderWidth: 1.5,
    borderColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatAvatarText: { color: COLORS.primarySoft, fontWeight: '800', fontSize: 13 },
  liveTitle: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
  liveSubText: { color: '#C7BDB3', fontSize: 12 },
  endPillBtn: {
    backgroundColor: COLORS.red,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  endPillText: { color: COLORS.white, fontWeight: '800', fontSize: 12 },
  safetyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.redSoft,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.redBorder,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  safetyBannerText: { color: COLORS.red, fontSize: 11, fontWeight: '700', flex: 1 },
  msgBubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.obsidian,
    padding: 12,
    borderRadius: RADIUS.lg,
    borderBottomRightRadius: 4,
    marginBottom: 12,
    maxWidth: '85%',
  },
  msgBubbleAstro: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    borderRadius: RADIUS.lg,
    borderBottomLeftRadius: 4,
    marginBottom: 12,
    maxWidth: '85%',
    ...SHADOWS.card,
  },
  msgText: { color: COLORS.white, fontSize: 13, lineHeight: 19 },
  msgTime: { color: '#C7BDB3', fontSize: 10, marginTop: 5, textAlign: 'right' },
  msgTextDark: { color: COLORS.text, fontSize: 13, lineHeight: 19 },
  msgTimeDark: { color: COLORS.muted, fontSize: 10, marginTop: 5 },
  cardHeaderInline: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 4 },
  chatInputRow: {
    flexDirection: 'row',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.card,
    gap: 8,
    alignItems: 'center',
  },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 11,
    color: COLORS.text,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.button,
  },

  // Call Ended
  successCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.greenSoft,
    borderWidth: 2,
    borderColor: COLORS.greenBorder,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  starRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 16 },

  // Wallet
  walletHero: {
    backgroundColor: '#FFE8C2',
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#F5C478',
    ...SHADOWS.card,
  },
  walletHeroIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F5C478',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletLabel: { color: '#92400E', fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  walletAmount: { color: '#7C2D12', fontSize: 26, fontWeight: '800', marginTop: 2, letterSpacing: -0.4 },
  walletSub: { color: '#C2410C', fontSize: 11, fontWeight: '600', marginTop: 2 },
  amtChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    minWidth: 66,
    flex: 1,
  },
  amtChipActive: { backgroundColor: '#EA580C', borderColor: '#EA580C' },
  amtChipText: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  amtChipTextActive: { color: COLORS.white },
  popularTag: { fontSize: 9, fontWeight: '700', color: COLORS.primary, marginTop: 1 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 1 },
  payChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  txCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },

  // Segments & Remedies
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: RADIUS.sm },
  segmentBtnActive: { backgroundColor: '#EA580C', ...SHADOWS.card },
  segmentText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  segmentTextActive: { color: COLORS.white },
  quoteTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  quoteMetaBox: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    marginTop: 10,
  },
  statusBadgeGold: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusBadgeGoldText: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800' },
  statusBadgeGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.greenSoft,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusBadgeGreenText: { color: COLORS.green, fontSize: 11, fontWeight: '800' },

  // History AI Summary
  aiSummaryBox: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.sm,
    padding: 8,
    marginVertical: 6,
  },
  aiSummaryLabel: { fontSize: 10, fontWeight: '800', color: COLORS.primaryDark, letterSpacing: 0.4 },
  aiSummaryText: { fontSize: 11, color: COLORS.textSecondary, lineHeight: 15, marginTop: 1 },
  historyMeta: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  historyMetaBold: { fontWeight: '700', color: COLORS.text },

  // Profile Menu
  profileEditPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF08A',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  profileEditPillText: { color: '#78350F', fontWeight: '700', fontSize: 11 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  menuValue: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginRight: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    marginTop: 2,
  },
  logoutBtnText: { color: COLORS.red, fontWeight: '800', fontSize: 13 },
});
