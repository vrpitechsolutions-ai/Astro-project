import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, View, Text, TextInput, TouchableOpacity, Pressable, StyleSheet, ScrollView, BackHandler, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../../theme/colors';
import { TopBar, Card, BottomNav, IconBadge } from '../../components/common/UI';
import { LANGUAGE_LABELS, useLanguage, type SupportedLanguage } from '../../languages';
import { apiClient } from '../../lib/api/client';
import { astrologerService } from '../../services/astrologerService';
import { consultationService } from '../../services/consultationService';
import { remedyService } from '../../services/remedyService';
import { supportService } from '../../services/supportService';
import type { AppNotification, AstrologerMe, Availability, Consultation, ConsultationHistory, Earnings, Kundali, Message, Payout, Performance, Quotation, Remedy, Review, SupportConfig } from '../../lib/api/types';

type AstroTab = 'Home' | 'Calls' | 'Earnings' | 'Profile';
type ConsoleTab = 'Kundali' | 'AI Summary' | 'Notes' | 'Remedy';
type SubScreen = 'main' | 'incoming' | 'console' | 'ended' | 'notifications' | 'payouts' | 'remedies' | 'availability' | 'performance' | 'support';

type Settlement = {
  total?: number;
  minutes?: number;
  astrologerEarning?: number;
  firstCallBonus?: number;
  offerApplied?: boolean;
};

function field(value: unknown, key: string): any {
  return value && typeof value === 'object' ? (value as Record<string, any>)[key] : undefined;
}

function formatDate(value?: unknown) {
  if (!value) return '';
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function AstrologerNavigator({ onLogout }: { onLogout: () => void }) {
  const { language, setLanguage, t } = useLanguage();
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [pendingLanguage, setPendingLanguage] = useState<SupportedLanguage>(language);
  const [customKundaliForm, setCustomKundaliForm] = useState({ name: '', dob: '', tob: '', birthPlace: '' });
  const [generatingKundali, setGeneratingKundali] = useState(false);
  const [tab, setTab] = useState<AstroTab>('Home');
  const [screen, setScreen] = useState<SubScreen>('main');
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('Kundali');
  const [isOnline, setIsOnline] = useState(false);
  const [audioOn, setAudioOn] = useState(true);
  const [chatOn, setChatOn] = useState(true);
  const [videoOn, setVideoOn] = useState(false);
  const [note, setNote] = useState('');
  const [remedyType, setRemedyType] = useState('Mantra');
  const [aiSummary, setAiSummary] = useState('');
  const [waiting, setWaiting] = useState<Consultation[]>([]);
  const [activeConsultation, setActiveConsultation] = useState<Consultation | null>(null);
  const [callHistory, setCallHistory] = useState<ConsultationHistory[]>([]);
  const [liveKundali, setLiveKundali] = useState<Kundali | null>(null);
  const [pastSummaries, setPastSummaries] = useState<ConsultationHistory[]>([]);
  const [liveMessages, setLiveMessages] = useState<Message[]>([]);
  const [consoleMessage, setConsoleMessage] = useState('');
  const [settlement, setSettlement] = useState<Settlement | null>(null);
  const [callFilter, setCallFilter] = useState<'All' | 'Audio' | 'Chat' | 'Video'>('All');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profile, setProfile] = useState<AstrologerMe | null>(null);
  const [profileForm, setProfileForm] = useState({ name: '', specialities: '', languages: '', experienceYears: '', bio: '', bankOrUpi: '' });
  const [performance, setPerformance] = useState<Performance | null>(null);
  const [earnings, setEarnings] = useState<Earnings | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [supportConfig, setSupportConfig] = useState<SupportConfig | null>(null);
  const [remediesTab, setRemediesTab] = useState<'Quotations' | 'Free remedies'>('Quotations');
  const [newQuotation, setNewQuotation] = useState(false);
  const [quotation, setQuotation] = useState({ name: '', amount: '', note: '' });
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [freeRemedies, setFreeRemedies] = useState<Remedy[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [busy, setBusy] = useState(false);

  const showError = useCallback((err: unknown, title = 'Request failed') => {
    const message = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Please try again.';
    Alert.alert(title, message);
  }, []);

  const loadAll = useCallback(async () => {
    const results = await Promise.allSettled([
      astrologerService.getMe(),
      astrologerService.getAvailability(),
      astrologerService.getPerformance(),
      astrologerService.getEarnings(),
      astrologerService.getPayouts(),
      astrologerService.getNotifications(),
      consultationService.getQueue(),
      consultationService.getActive(),
      consultationService.list({ limit: 50 }),
      remedyService.getSent(),
      remedyService.getFree(),
      supportService.getConfig('ASTROLOGER'),
    ]);
    const value = <T,>(index: number): T | undefined => {
      const r = results[index];
      return r && r.status === 'fulfilled' ? (r.value as T) : undefined;
    };
    const me = value<AstrologerMe>(0);
    if (me) {
      setProfile(me);
      setProfileForm({
        name: String(me.name || ''),
        specialities: Array.isArray(me.specialities) ? me.specialities.join(', ') : '',
        languages: Array.isArray(me.languages) ? me.languages.join(', ') : '',
        experienceYears: me.experienceYears != null ? String(me.experienceYears) : '',
        bio: String(me.bio || ''),
        bankOrUpi: String(me.bankOrUpi || ''),
      });
    }
    const avail = value<Availability>(1);
    if (avail) {
      setIsOnline(Boolean(avail.online));
      setAudioOn(avail.audio !== false);
      setChatOn(avail.chat !== false);
      setVideoOn(Boolean(avail.video));
    }
    const perf = value<Performance>(2);
    if (perf) setPerformance(perf);
    const earn = value<Earnings>(3);
    if (earn) setEarnings(earn);
    const pay = value<{ items: Payout[] }>(4);
    if (pay) setPayouts(pay.items);
    const notif = value<{ items: AppNotification[]; unreadCount: number }>(5);
    if (notif) {
      setNotifications(notif.items);
      setUnreadCount(notif.unreadCount);
    }
    const queue = value<{ items: Consultation[] }>(6);
    if (queue) setWaiting(queue.items);
    const active = value<Consultation | null>(7);
    if (active !== undefined) setActiveConsultation(active);
    const history = value<{ items: ConsultationHistory[] }>(8);
    if (history) {
      setCallHistory(history.items);
      const revs = history.items.filter((c) => c.rating != null).map((c, i) => ({
        id: c.id,
        rating: Number(c.rating),
        review: String(c.review || ''),
        userName: String(c.userName || 'User'),
        createdAt: c.endedAt,
      })) as Review[];
      setReviews(revs);
    }
    const sent = value<{ items: Quotation[] }>(9);
    if (sent) setQuotations(sent.items);
    const free = value<{ items: Remedy[] }>(10);
    if (free) setFreeRemedies(free.items);
    const cfg = value<SupportConfig>(11);
    if (cfg) setSupportConfig(cfg);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const id = setInterval(() => {
      if (screen === 'main') {
        void Promise.allSettled([consultationService.getQueue(), consultationService.getActive()]).then(([q, a]) => {
          if (q.status === 'fulfilled') setWaiting(q.value.items);
          if (a.status === 'fulfilled') setActiveConsultation(a.value);
        });
      }
    }, 4000);
    return () => clearInterval(id);
  }, [screen]);

  const loadConsoleData = useCallback(async (id: string) => {
    try {
      const [k, h, m] = await Promise.all([consultationService.getKundali(id), consultationService.getHistory(id), consultationService.getMessages(id)]);
      setLiveKundali(k);
      setPastSummaries(h.items);
      setLiveMessages(m.items);
      const active = await consultationService.getActive();
      if (active) setActiveConsultation(active);
    } catch (err) {
      showError(err, 'Could not load consultation details');
    }
  }, [showError]);

  useEffect(() => {
    if (screen === 'console' && activeConsultation) void loadConsoleData(activeConsultation.id);
  }, [screen, activeConsultation?.id, loadConsoleData]);

  const patchAvailability = useCallback(async (patch: Parameters<typeof astrologerService.patchAvailability>[0]) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await astrologerService.patchAvailability(patch);
      setIsOnline(Boolean(res.online));
      setAudioOn(res.audio !== false);
      setChatOn(res.chat !== false);
      setVideoOn(Boolean(res.video));
    } catch (err) {
      showError(err, 'Could not update availability');
    } finally {
      setBusy(false);
    }
  }, [busy, showError]);

  const takeBreak = useCallback(async (minutes: number) => {
    try {
      const res = await astrologerService.takeBreak(minutes);
      setIsOnline(Boolean(res.online));
      Alert.alert('Break started', `You are offline for ${minutes} minutes.`);
    } catch (err) {
      showError(err, 'Could not start break');
    }
  }, [showError]);

  const acceptIncoming = useCallback(async (c: Consultation) => {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await consultationService.accept(c.id);
      setActiveConsultation(updated);
      setWaiting((prev) => prev.filter((x) => x.id !== c.id));
      setConsoleTab('Kundali');
      setScreen('console');
    } catch (err) {
      showError(err, 'Could not accept consultation');
      await loadAll();
    } finally {
      setBusy(false);
    }
  }, [busy, loadAll, showError]);

  const rejectIncoming = useCallback(async (c: Consultation) => {
    try {
      await consultationService.reject(c.id);
      setWaiting((prev) => prev.filter((x) => x.id !== c.id));
    } catch (err) {
      showError(err, 'Could not reject consultation');
      await loadAll();
    }
  }, [loadAll, showError]);

  const endCall = useCallback(async () => {
    if (!activeConsultation || busy) return;
    setBusy(true);
    try {
      const res = await apiClient.post<Settlement>(`/consultations/${activeConsultation.id}/end`, {});
      setSettlement(res);
      setLiveKundali(null);
      setPastSummaries([]);
      setScreen('ended');
      await loadAll();
    } catch (err) {
      showError(err, 'Could not end consultation');
    } finally {
      setBusy(false);
    }
  }, [activeConsultation, busy, loadAll, showError]);

  const sendRemedyNote = useCallback(async () => {
    if (!activeConsultation || !note.trim()) return;
    try {
      await consultationService.addNote(activeConsultation.id, { remedyType, body: note.trim() });
      setNote('');
      Alert.alert('Remedy saved', 'The remedy note is attached to this consultation.');
    } catch (err) {
      showError(err, 'Could not save remedy');
    }
  }, [activeConsultation, note, remedyType, showError]);

  const sendConsoleMessage = useCallback(async () => {
    const body = consoleMessage.trim();
    if (!activeConsultation || !body) return;
    try {
      const message = await consultationService.sendMessage(activeConsultation.id, body);
      setLiveMessages((prev) => [...prev, message]);
      setConsoleMessage('');
    } catch (err) {
      showError(err, 'Could not send message');
    }
  }, [activeConsultation, consoleMessage, showError]);

  const saveAiSummary = useCallback(async () => {
    if (!activeConsultation || !aiSummary.trim()) return;
    try {
      await consultationService.saveSummary(activeConsultation.id, { aiSummary: aiSummary.trim(), isSolved: true });
      setAiSummary('');
      Alert.alert('Summary saved', 'Visible to the next astrologer only after this call ends.');
    } catch (err) {
      showError(err, 'Could not save summary');
    }
  }, [activeConsultation, aiSummary, showError]);

  const createAndShareQuote = useCallback(async (poojaName: string, amountStr: string, notes: string, userId?: string) => {
    if (!userId) {
      Alert.alert('No client', 'Open a consultation or select a client before sending a quotation.');
      return;
    }
    const amount = Number(amountStr.replace(/[^0-9.]/g, ''));
    if (!poojaName.trim() || !amount) {
      Alert.alert('Invalid quotation', 'Enter a pooja name and amount.');
      return;
    }
    setBusy(true);
    try {
      const q = await remedyService.createQuote({ userId, consultationId: activeConsultation?.id, poojaName: poojaName.trim(), amount, notes: notes || undefined });
      const shared = await remedyService.share(q.id);
      await Linking.openURL(shared.whatsappUrl);
      setQuotation({ name: '', amount: '', note: '' });
      setNewQuotation(false);
      await loadAll();
    } catch (err) {
      showError(err, 'Could not send quotation');
    } finally {
      setBusy(false);
    }
  }, [activeConsultation?.id, loadAll, showError]);

  const saveProfile = useCallback(async () => {
    setBusy(true);
    try {
      const res = await astrologerService.patchMe({
        name: profileForm.name.trim() || undefined,
        bio: profileForm.bio,
        languages: profileForm.languages.split(',').map((s) => s.trim()).filter(Boolean),
        specialities: profileForm.specialities.split(',').map((s) => s.trim()).filter(Boolean),
        experienceYears: profileForm.experienceYears ? Number(profileForm.experienceYears) : undefined,
        bankOrUpi: profileForm.bankOrUpi || undefined,
      });
      setProfile(res);
      setEditingProfile(false);
      Alert.alert('Profile saved');
    } catch (err) {
      showError(err, 'Could not save profile');
    } finally {
      setBusy(false);
    }
  }, [profileForm, showError]);

  const markNotificationsRead = useCallback(async () => {
    try {
      await astrologerService.markNotificationsRead();
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      showError(err, 'Could not mark notifications read');
    }
  }, [showError]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'incoming' || screen === 'console') {
        setScreen('main');
        return true;
      }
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

  if (screen === 'incoming') {
    const incoming = waiting[0];
    if (!incoming) {
      return (
        <View style={styles.incomingContainer}>
          <Text style={styles.incomingName}>No incoming calls</Text>
          <Text style={[styles.incomingMeta, { marginTop: 8 }]}>When a user requests a consultation, it will appear here.</Text>
          <TouchableOpacity onPress={() => setScreen('main')} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Back to dashboard</Text>
          </TouchableOpacity>
        </View>
      );
    }
    const incomingName = String(incoming.userName || 'User');
    return (
      <View style={styles.incomingContainer}>
        <View style={styles.incomingBadge}>
          <Ionicons name="call" size={14} color={COLORS.goldBright} />
          <Text style={styles.incomingHeader}>Incoming {String(incoming.mode).toLowerCase()} call</Text>
        </View>
        <View style={styles.avatarRing}>
          <View style={styles.avatarInner}>
            <Text style={styles.avatarInitials}>{incomingName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.incomingName}>{incomingName}</Text>
        <Text style={styles.incomingMeta}>{field(incoming.user, 'isNewUserOffer') ? 'New user  •  ' : ''}Topic: {String(incoming.topic || 'General')}</Text>
        <View style={styles.timerPill}>
          <Ionicons name="time-outline" size={14} color={COLORS.goldBright} />
          <Text style={styles.incomingTimer}>Requested {formatDate(incoming.requestedAt)}</Text>
        </View>
        <Text style={styles.incomingHint}>Kundali and past summary will open once you accept.</Text>
        <View style={styles.incomingActions}>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <TouchableOpacity onPress={() => rejectIncoming(incoming)} disabled={busy} style={[styles.circleBtn, { backgroundColor: COLORS.red }]} activeOpacity={0.85}>
              <Ionicons name="close" size={30} color={COLORS.white} />
            </TouchableOpacity>
            <Text style={styles.circleBtnLabel}>Decline</Text>
          </View>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <TouchableOpacity onPress={() => acceptIncoming(incoming)} disabled={busy} style={[styles.circleBtn, { backgroundColor: COLORS.green }]} activeOpacity={0.85}>
              <Ionicons name="call" size={28} color={COLORS.white} />
            </TouchableOpacity>
            <Text style={styles.circleBtnLabel}>Accept</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => { void patchAvailability({ online: false }); setScreen('main'); }} style={{ marginTop: 28, padding: 8 }}>
          <Text style={{ color: '#C7BDB3', fontWeight: '600', fontSize: 13 }}>Set me offline</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (screen === 'console') {
    return (
      <View style={styles.root}>
        <View style={styles.liveHeaderWrap}>
          <View style={styles.liveHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <View style={styles.liveDot} />
              <Text style={styles.liveTitle} numberOfLines={1}>
                LIVE  {String(activeConsultation?.userName || 'User')} - {String(activeConsultation?.topic || 'General')}
              </Text>
            </View>
            <View style={styles.liveTimePill}>
              <Text style={styles.liveTime}>{String(activeConsultation?.mode || 'AUDIO')}</Text>
            </View>
          </View>
          <View style={styles.liveSubBar}>
            <Text style={styles.liveSubText}>{String(activeConsultation?.mode || 'AUDIO')} consultation • Rs {Number(activeConsultation?.ratePerMin || profile?.consultationRatePerMin || 0)}/min</Text>
            <Text style={styles.liveSubText}>{activeConsultation?.offerApplied ? 'First-call offer applied' : 'Billed per minute'}</Text>
          </View>
        </View>

        <View style={styles.segmentRow}>
          {(['Kundali', 'AI Summary', 'Notes', 'Remedy'] as ConsoleTab[]).map((t) => (
            <TouchableOpacity key={t} onPress={() => setConsoleTab(t)} style={[styles.segmentBtn, consoleTab === t && styles.segmentBtnActive]} activeOpacity={0.8}>
              <Text style={[styles.segmentText, consoleTab === t && styles.segmentTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {consoleTab === 'Kundali' && (
            <Card>
              <View style={styles.cardHeaderInline}>
                <IconBadge name="planet" size={34} iconSize={16} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Lagna Kundali</Text>
                  <Text style={styles.mutedText}>
                    Lagna: {String(liveKundali?.lagna || '-')} • Moon: {String(liveKundali?.moonSign || '-')} • Nakshatra: {String(liveKundali?.nakshatra || '-')}
                  </Text>
                </View>
              </View>
              <View style={styles.kundaliBox}>
                <Text style={styles.kundaliText}>Lagna: {String(liveKundali?.lagna || '-')}  |  Sun: {String(liveKundali?.sunSign || '-')}</Text>
                <Text style={styles.kundaliText}>Moon: {String(liveKundali?.moonSign || '-')}  |  Nakshatra: {String(liveKundali?.nakshatra || '-')}</Text>
              </View>
              <Text style={[styles.cardTitle, { marginTop: 14 }]}>Shani Details</Text>
              <Text style={styles.bodyText}>{String((liveKundali?.shaniDetails as any)?.status || 'Calculated during birth details creation')}</Text>
              <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#EFE3C8' }}>
                <Text style={[styles.cardTitle, { marginBottom: 6 }]}>Check another person’s Kundali</Text>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  value={customKundaliForm.name}
                  onChangeText={(v) => setCustomKundaliForm((p) => ({ ...p, name: v }))}
                  placeholder="Enter name"
                  style={styles.input}
                  placeholderTextColor={COLORS.muted}
                />
                <Text style={styles.label}>Date of Birth (DD/MM/YYYY)</Text>
                <TextInput
                  value={customKundaliForm.dob}
                  onChangeText={(v) => setCustomKundaliForm((p) => ({ ...p, dob: v }))}
                  placeholder="14/08/1996"
                  style={styles.input}
                  placeholderTextColor={COLORS.muted}
                />
                <Text style={styles.label}>Time of Birth (HH:MM AM/PM)</Text>
                <TextInput
                  value={customKundaliForm.tob}
                  onChangeText={(v) => setCustomKundaliForm((p) => ({ ...p, tob: v }))}
                  placeholder="06:42 AM"
                  style={styles.input}
                  placeholderTextColor={COLORS.muted}
                />
                <Text style={styles.label}>Place of Birth</Text>
                <TextInput
                  value={customKundaliForm.birthPlace}
                  onChangeText={(v) => setCustomKundaliForm((p) => ({ ...p, birthPlace: v }))}
                  placeholder="Hyderabad, India"
                  style={styles.input}
                  placeholderTextColor={COLORS.muted}
                />
                <TouchableOpacity
                  onPress={async () => {
                    if (!customKundaliForm.dob.trim() || !customKundaliForm.tob.trim() || !customKundaliForm.birthPlace.trim()) {
                      Alert.alert('Missing details', 'Please enter DOB, TOB, and Place of Birth.');
                      return;
                    }
                    setGeneratingKundali(true);
                    try {
                      const res = await apiClient.post<Kundali>('/api/kundali/preview', customKundaliForm);
                      setLiveKundali(res);
                    } catch (err) {
                      showError(err);
                    } finally {
                      setGeneratingKundali(false);
                    }
                  }}
                  disabled={generatingKundali}
                  style={styles.primaryBtn}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>
                    {generatingKundali ? 'Generating...' : 'Generate Kundali'}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={styles.inlineNotice}>
                <Ionicons name="eye-off-outline" size={14} color={COLORS.muted} />
                <Text style={styles.mutedText}>Kundali and history auto-hide the moment the call ends.</Text>
              </View>
            </Card>
          )}
          {consoleTab === 'AI Summary' && (
            <Card>
              <View style={styles.viewOnlyBadge}>
                <Ionicons name="lock-closed" size={12} color={COLORS.red} />
                <Text style={styles.viewOnlyText}>VIEW ONLY - visible during call</Text>
              </View>
              <Text style={styles.cardTitle}>Past Consultation History</Text>
              {pastSummaries.length === 0 ? (
                <Text style={[styles.mutedText, { marginTop: 6 }]}>No previous AI summaries for this user.</Text>
              ) : pastSummaries.map((p) => (
                <View key={p.id} style={styles.aiDetailList}>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Status: </Text>{p.isSolved ? 'solved' : 'partly solved'}</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>{formatDate(p.endedAt)} - {String(field(p.astrologer, 'name') || 'Session')}: </Text>{String(p.aiSummary || '')}</Text>
                </View>
              ))}
              <Text style={[styles.label, { marginTop: 12 }]}>Save AI summary for next astrologer</Text>
              <TextInput value={aiSummary} onChangeText={setAiSummary} placeholder="Key takeaways..." multiline style={styles.textArea} placeholderTextColor={COLORS.muted} />
              <TouchableOpacity onPress={saveAiSummary} disabled={!aiSummary.trim()} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Save summary</Text>
              </TouchableOpacity>
              <Text style={[styles.mutedText, { marginTop: 8 }]}>No copy or export</Text>
            </Card>
          )}
          {consoleTab === 'Notes' && (
            <Card>
              <Text style={styles.cardTitle}>Prescribe Remedy</Text>
              <View style={styles.chipRow}>
                {['Mantra', 'Fasting', 'Gemstone', 'Donation'].map((c) => (
                  <TouchableOpacity key={c} onPress={() => setRemedyType(c)} style={[styles.chip, remedyType === c && styles.chipActive]}><Text style={[styles.chipText, remedyType === c && styles.chipTextActive]}>{c}</Text></TouchableOpacity>
                ))}
              </View>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Type remedy / note..."
                multiline
                style={styles.textArea}
                placeholderTextColor={COLORS.muted}
              />
              <TouchableOpacity onPress={sendRemedyNote} disabled={!note.trim()} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Save remedy note</Text>
              </TouchableOpacity>
              {activeConsultation && (
                <>
                  <Text style={[styles.label, { marginTop: 14 }]}>Chat messages</Text>
                  {liveMessages.slice(-5).map((m) => (
                    <Text key={m.id} style={styles.bodyText}>{m.senderRole === 'ASTROLOGER' ? 'You' : 'User'}: {m.body}</Text>
                  ))}
                  <TextInput value={consoleMessage} onChangeText={setConsoleMessage} placeholder="Reply to user..." style={[styles.input, { marginTop: 8 }]} placeholderTextColor={COLORS.muted} />
                  <TouchableOpacity onPress={sendConsoleMessage} disabled={!consoleMessage.trim()} style={[styles.primaryBtn, { minHeight: 42 }]}>
                    <Text style={styles.primaryBtnText}>Send message</Text>
                  </TouchableOpacity>
                </>
              )}
            </Card>
          )}
          {consoleTab === 'Remedy' && (
            <Card>
              <Text style={styles.cardTitle}>Send Pooja Quotation</Text>
              <Text style={styles.label}>Pooja name</Text>
              <TextInput value={quotation.name} onChangeText={(v) => setQuotation({ ...quotation, name: v })} style={styles.input} placeholder="Shani Shanti" placeholderTextColor={COLORS.muted} />
              <Text style={styles.label}>Amount</Text>
              <TextInput value={quotation.amount} onChangeText={(v) => setQuotation({ ...quotation, amount: v })} style={styles.input} keyboardType="number-pad" placeholder="2100" placeholderTextColor={COLORS.muted} />
              <Text style={styles.label}>Notes (optional)</Text>
              <TextInput value={quotation.note} onChangeText={(v) => setQuotation({ ...quotation, note: v })} placeholder="e.g. Perform on Saturday evening with sankalp" style={styles.input} placeholderTextColor={COLORS.muted} />
              <View style={styles.waPreviewBox}>
                <View style={styles.cardHeaderInline}>
                  <Ionicons name="logo-whatsapp" size={15} color={COLORS.green} />
                  <Text style={{ color: COLORS.green, fontWeight: '800', fontSize: 12 }}>WhatsApp preview</Text>
                </View>
                <Text style={styles.bodyText}>Pooja: {quotation.name || 'Pooja'} | Amount: Rs {quotation.amount || '0'} | From: {profile?.name || 'Astrologer'}</Text>
              </View>
              <TouchableOpacity onPress={() => createAndShareQuote(quotation.name, quotation.amount, quotation.note, activeConsultation?.userId)} disabled={busy} style={[styles.primaryBtn, { backgroundColor: COLORS.whatsapp, marginTop: 14 }]} activeOpacity={0.85}>
                <Ionicons name="logo-whatsapp" size={17} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>{busy ? 'Sending...' : 'Send on WhatsApp'}</Text>
              </TouchableOpacity>
            </Card>
          )}
        </ScrollView>

        <View style={styles.consoleFooter}>
          <Text style={styles.mutedText}>Mute  •  Hold  •  Chat  |  Screenshots disabled</Text>
          <TouchableOpacity onPress={endCall} disabled={busy} style={[styles.redBtn, { marginTop: 10 }]} activeOpacity={0.85}>
            <Ionicons name="call" size={17} color={COLORS.white} style={{ transform: [{ rotate: '135deg' }] }} />
            <Text style={styles.primaryBtnText}>{busy ? 'Ending...' : 'End call'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (screen === 'ended') {
    return (
      <View style={styles.endedContainer}>
        <View style={styles.successCircle}>
          <Ionicons name="checkmark" size={30} color={COLORS.green} />
        </View>
        <Text style={[styles.pageTitle, { textAlign: 'center' }]}>{t.consultation.ended} - {settlement?.minutes ?? 1}m</Text>
        <Text style={[styles.mutedText, { textAlign: 'center' }]}>
          {String(activeConsultation?.userName || 'User')}  •  Consultation: {String(activeConsultation?.topic || 'General')}
        </Text>
        <Card style={{ marginTop: 18 }}>
          <Text style={styles.mutedText}>Session payout  •  {String(profile?.level || 'Expert')}</Text>
          <Text style={styles.bigAmount}>Earned  Rs {Number(settlement?.astrologerEarning || 0).toFixed(2)}</Text>
          <View style={styles.divider} />
          <Text style={styles.bodyText}>Client charged: Rs {Number(settlement?.total || 0).toFixed(2)}</Text>
          <Text style={styles.bodyText}>First-call guarantee bonus: Rs {Number(settlement?.firstCallBonus || 0).toFixed(2)}</Text>
          <Text style={[styles.mutedText, { marginTop: 8 }]}>Kundali and history are now hidden. AI summary of this call saved for the next astrologer.</Text>
          <Text style={styles.mutedText}>Rating will appear after user submits</Text>
        </Card>
        <TouchableOpacity onPress={() => setScreen('main')} style={styles.primaryBtn} activeOpacity={0.85}>
          <Text style={styles.primaryBtnText}>Back to dashboard</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => { void patchAvailability({ online: true }); setScreen('main'); }} style={[styles.outlineBtn, { marginTop: 10 }]} activeOpacity={0.8}>
          <Text style={styles.outlineBtnText}>Go online for next call</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (screen === 'notifications') {
    return (
      <View style={styles.root}>
        <TopBar title="Notifications" badge="ASTROLOGER" onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.mutedText}>{unreadCount} unread</Text>
            <TouchableOpacity onPress={markNotificationsRead}>
              <Text style={styles.seeAllText}>Mark all read</Text>
            </TouchableOpacity>
          </View>
          {notifications.length === 0 ? (
            <Text style={[styles.mutedText, { marginTop: 16, textAlign: 'center' }]}>No notifications yet.</Text>
          ) : notifications.map((n) => (
            <Card key={n.id} style={styles.notifCard}>
              <IconBadge name={n.read ? 'notifications-outline' : 'star'} color={COLORS.goldBright} bg={COLORS.goldSoft} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{String(n.title || 'Notification')}</Text>
                <Text style={styles.mutedText}>{String(n.body || '')} • {formatDate(n.createdAt)}</Text>
              </View>
            </Card>
          ))}
        </ScrollView>
      </View>
    );
  }

  if (screen === 'support') {
    return (
      <View style={styles.root}>
        <TopBar title="Help & Support" badge="ASTROLOGER" onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={{ backgroundColor: '#FFE8C2', borderColor: '#F5C478', borderWidth: 1.5 }}>
            <View style={styles.cardHeaderInline}>
              <Ionicons name="headset" size={20} color="#EA580C" />
              <Text style={[styles.cardTitle, { color: '#7C2D12', fontSize: 17 }]}>Contact our team</Text>
            </View>
            <Text style={{ color: '#92400E', fontSize: 13, marginBottom: 14 }}>Astrologer help desk & FAQs</Text>
            <View style={styles.supportRow}>
              <Ionicons name="mail-outline" size={16} color="#EA580C" />
              <Text style={{ color: '#451A03', fontWeight: '600', fontSize: 13 }}>{supportConfig?.email || 'support@astroconnect.in'}</Text>
            </View>
            <View style={[styles.supportRow, { marginTop: 8 }]}>
              <Ionicons name="call-outline" size={16} color="#EA580C" />
              <Text style={{ color: '#451A03', fontWeight: '600', fontSize: 13 }}>{supportConfig?.phone || ''}</Text>
            </View>
            <Text style={{ color: '#92400E', fontSize: 12, marginTop: 12 }}>We usually respond within {String(supportConfig?.responseSla || 24)} hours.</Text>
          </Card>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'payouts') {
    return (
      <View style={styles.root}>
        <TopBar title="Payouts" badge="ASTROLOGER" onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.obsidianHero}>
            <Text style={styles.heroLabel}>PAYOUT SUMMARY</Text>
            <Text style={styles.heroAmount}>Rs {Number(earnings?.total || 0).toFixed(2)}</Text>
            <Text style={styles.heroSub}>{String(profileForm.bankOrUpi || 'Bank / UPI not set')}</Text>
          </View>
          <Text style={styles.sectionTitle}>Payout history</Text>
          {payouts.length === 0 ? (
            <Text style={[styles.mutedText, { marginTop: 8 }]}>No payouts processed yet.</Text>
          ) : payouts.map((p) => {
            const paid = String(p.status) === 'PAID';
            return (
              <Card key={p.id} style={styles.txCard}>
                <IconBadge name={paid ? 'checkmark-circle' : 'hourglass'} color={paid ? COLORS.green : COLORS.primary} bg={paid ? COLORS.greenSoft : COLORS.goldSoft} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bodyTextStrong}>{formatDate(p.createdAt)} • {String(p.status || 'PENDING')}</Text>
                  <Text style={styles.mutedText}>{String(p.id)}</Text>
                </View>
                <Text style={{ color: paid ? COLORS.green : COLORS.primary, fontWeight: '800', fontSize: 14 }}>Rs {Number(p.amount || 0).toFixed(2)}</Text>
              </Card>
            );
          })}
          {payouts.length > 0 && (
            <TouchableOpacity onPress={() => astrologerService.getStatement(payouts[0].id).then((s) => Alert.alert('Payout statement', JSON.stringify(s, null, 2))).catch((e) => showError(e))} style={styles.primaryBtn} activeOpacity={0.85}>
              <Ionicons name="download-outline" size={17} color={COLORS.white} />
              <Text style={styles.primaryBtnText}>View latest statement</Text>
            </TouchableOpacity>
          )}
          <Text style={[styles.mutedText, { textAlign: 'center', marginTop: 10 }]}>Level slab applied automatically; GST is not deducted from you.</Text>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'remedies') {
    return (
      <View style={styles.root}>
        <TopBar title="Remedies" badge="ASTROLOGER" onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={[styles.segmentRow, { marginBottom: 14, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border }]}>
            <TouchableOpacity onPress={() => setRemediesTab('Quotations')} style={[styles.segmentBtn, remediesTab === 'Quotations' && styles.segmentBtnActive]} activeOpacity={0.8}>
              <Text style={[styles.segmentText, remediesTab === 'Quotations' && styles.segmentTextActive]}>Quotations</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setRemediesTab('Free remedies')} style={[styles.segmentBtn, remediesTab === 'Free remedies' && styles.segmentBtnActive]} activeOpacity={0.8}>
              <Text style={[styles.segmentText, remediesTab === 'Free remedies' && styles.segmentTextActive]}>Free remedies</Text>
            </TouchableOpacity>
          </View>

          {remediesTab === 'Quotations' && (
            <>
              {quotations.length === 0 ? (
                <Text style={[styles.mutedText, { marginTop: 8 }]}>No quotations sent yet.</Text>
              ) : quotations.map((q) => {
                const status = String(q.status || 'PENDING');
                return (
                  <Card key={q.id} style={styles.txCard}>
                    <IconBadge name="receipt-outline" color={status === 'PAID' ? COLORS.green : COLORS.primary} bg={status === 'PAID' ? COLORS.greenSoft : COLORS.goldSoft} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{String(q.quoteCode || q.id)} • {String(field(q.user, 'name') || 'Client')}</Text>
                      <Text style={styles.mutedText}>{q.poojaName}  •  Rs {q.amount}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: status === 'PAID' ? COLORS.greenSoft : status === 'PENDING' ? COLORS.goldSoft : COLORS.indigoSoft }]}>
                      <Text style={{ color: status === 'PAID' ? COLORS.green : status === 'PENDING' ? COLORS.primaryDark : COLORS.indigo, fontWeight: '800', fontSize: 10 }}>
                        {status}
                      </Text>
                    </View>
                  </Card>
                );
              })}
              <TouchableOpacity onPress={() => setNewQuotation(true)} style={styles.primaryBtn} activeOpacity={0.85}>
                <Ionicons name="add-circle-outline" size={18} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>New quotation</Text>
              </TouchableOpacity>
              {newQuotation && (
                <Card style={{ marginTop: 12 }}>
                  <Text style={styles.cardTitle}>Create quotation</Text>
                  <Text style={styles.label}>Pooja name</Text>
                  <TextInput value={quotation.name} onChangeText={(v) => setQuotation({ ...quotation, name: v })} placeholder="Shani Shanti" style={styles.input} placeholderTextColor={COLORS.muted} />
                  <Text style={styles.label}>Amount</Text>
                  <TextInput value={quotation.amount} onChangeText={(v) => setQuotation({ ...quotation, amount: v })} placeholder="Rs 2,100" keyboardType="number-pad" style={styles.input} placeholderTextColor={COLORS.muted} />
                  <Text style={styles.label}>Notes (optional)</Text>
                  <TextInput value={quotation.note} onChangeText={(v) => setQuotation({ ...quotation, note: v })} placeholder="Perform on Saturday evening" style={styles.input} placeholderTextColor={COLORS.muted} />
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      onPress={() => createAndShareQuote(quotation.name, quotation.amount, quotation.note, activeConsultation?.userId || callHistory[0]?.userId)}
                      style={[styles.halfBtn, { backgroundColor: COLORS.whatsapp }]}
                      activeOpacity={0.85}
                    >
                      <Ionicons name="logo-whatsapp" size={15} color={COLORS.white} />
                      <Text style={styles.primaryBtnTextSm}>Send WhatsApp</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setNewQuotation(false)} style={[styles.halfBtn, styles.outlineMiniBtn]} activeOpacity={0.8}>
                      <Text style={styles.outlineBtnText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              )}
            </>
          )}

          {remediesTab === 'Free remedies' && (
            <>
              {freeRemedies.length === 0 ? (
                <Text style={[styles.mutedText, { marginTop: 8 }]}>No free remedies available.</Text>
              ) : freeRemedies.map((r) => (
                <Card key={r.id}>
                  <View style={styles.cardHeaderInline}>
                    <IconBadge name="flame-outline" size={32} iconSize={16} />
                    <Text style={styles.cardTitle}>{String(r.title || 'Remedy')}</Text>
                  </View>
                  <Text style={styles.bodyText}>{String(r.description || '')}</Text>
                </Card>
              ))}
              <TouchableOpacity onPress={() => {
                if (!freeRemedies.length) return;
                const r = freeRemedies[0];
                void Linking.openURL(`https://wa.me/?text=${encodeURIComponent(`${r.title || 'Free remedy'}: ${r.description || ''}`)}`);
              }} style={styles.primaryBtn} activeOpacity={0.85}>
                <Ionicons name="share-social-outline" size={17} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>Share free remedy</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  if (screen === 'availability') {
    return (
      <View style={styles.root}>
        <TopBar title="Availability" badge="ASTROLOGER" onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card>
            <Text style={styles.cardTitle}>Online modes</Text>
            <View style={styles.modeRow}>
              <TouchableOpacity onPress={() => void patchAvailability({ audio: !audioOn })} style={[styles.modeBtn, audioOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                <Ionicons name="call" size={20} color={audioOn ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.modeLabel, audioOn && styles.modeLabelOn]}>Audio</Text>
                <Text style={styles.modeState}>{audioOn ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => void patchAvailability({ chat: !chatOn })} style={[styles.modeBtn, chatOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                <Ionicons name="chatbubbles" size={20} color={chatOn ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.modeLabel, chatOn && styles.modeLabelOn]}>Chat</Text>
                <Text style={styles.modeState}>{chatOn ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => void patchAvailability({ video: !videoOn })} style={[styles.modeBtn, videoOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                <Ionicons name="videocam" size={20} color={videoOn ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.modeLabel, videoOn && styles.modeLabelOn]}>Video</Text>
                <Text style={styles.modeState}>{videoOn ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => takeBreak(30)} style={[styles.outlineBtn, { marginTop: 12 }]} activeOpacity={0.8}>
              <Ionicons name="cafe-outline" size={16} color={COLORS.obsidian} />
              <Text style={styles.outlineBtnText}>Take a 30-min break</Text>
            </TouchableOpacity>
          </Card>
          <Card>
            <Text style={[styles.cardTitle, { marginBottom: 6 }]}>Weekly schedule</Text>
            {['Mon 09:00 - 18:00', 'Tue 09:00 - 18:00', 'Wed 09:00 - 18:00', 'Thu 09:00 - 18:00', 'Fri 09:00 - 18:00', 'Sat 10:00 - 16:00', 'Sun 10:00 - 14:00'].map((d) => (
              <View key={d} style={styles.scheduleRow}>
                <Ionicons name="calendar-outline" size={14} color={COLORS.primary} />
                <Text style={styles.bodyText}>{d}</Text>
              </View>
            ))}
            <Text style={[styles.mutedText, { marginTop: 8 }]}>Staying online and responding quickly improves your priority.</Text>
          </Card>
          <TouchableOpacity onPress={() => void patchAvailability({ online: isOnline, audio: audioOn, chat: chatOn, video: videoOn })} disabled={busy} style={styles.primaryBtn} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>{busy ? 'Saving...' : 'Save availability'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'performance') {
    return (
      <View style={styles.root}>
        <TopBar title="Performance" badge="ASTROLOGER" onBackPress={() => setScreen('main')} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.pageTitle}>Performance</Text>
          <View style={styles.statGrid}>
            <Card style={styles.statCard}>
              <IconBadge name="call" color={COLORS.green} bg={COLORS.greenSoft} />
              <Text style={styles.statVal}>{Number(performance?.lifetimeCalls || 0).toLocaleString('en-IN')}</Text>
              <Text style={styles.mutedText}>Lifetime calls</Text>
              <Text style={styles.statSub}>{Number(performance?.totalCalls || 0)} in {String(performance?.range || '7d')}</Text>
            </Card>
            <Card style={styles.statCard}>
              <IconBadge name="time" color={COLORS.primary} bg={COLORS.goldSoft} />
              <Text style={styles.statVal}>{Number(performance?.avgCallMinutes || 0)}m</Text>
              <Text style={styles.mutedText}>Avg duration</Text>
              <Text style={styles.statSub}>{Number(performance?.totalMinutes || 0)} min total</Text>
            </Card>
            <Card style={styles.statCard}>
              <IconBadge name="star" color={COLORS.goldBright} bg={COLORS.goldSoft} />
              <Text style={styles.statVal}>{Number(performance?.rating || profile?.rating || 0).toFixed(1)}/5</Text>
              <Text style={styles.mutedText}>Rating</Text>
              <Text style={styles.statSub}>{Number(performance?.ratingCount || 0)} reviews</Text>
            </Card>
            <Card style={styles.statCard}>
              <IconBadge name="wallet" color={COLORS.obsidian} bg={COLORS.bgElevated} />
              <Text style={styles.statVal}>Rs {Number(earnings?.total || performance?.totalEarnings || 0).toFixed(0)}</Text>
              <Text style={styles.mutedText}>Earnings</Text>
              <Text style={styles.statSub}>{Number(performance?.solvedPercent || 0)}% solved</Text>
            </Card>
          </View>
          <Card>
            <Text style={styles.cardTitle}>Calls this week  •  118 total</Text>
            <View style={styles.weekRow}>
              {[['Mon', 14], ['Tue', 18], ['Wed', 15], ['Thu', 22], ['Fri', 19], ['Sat', 17], ['Sun', 13]].map(([d, v]) => (
                <View key={String(d)} style={styles.weekItem}>
                  <Text style={styles.weekVal}>{v}</Text>
                  <View style={[styles.weekBar, { height: 14 + Number(v) * 2.2 }]} />
                  <Text style={styles.weekDay}>{d}</Text>
                </View>
              ))}
            </View>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Ratings</Text>
            <Text style={styles.bodyTextStrong}>4.9 average</Text>
            <View style={styles.ratingRow}>
              {([['5', 88], ['4', 9], ['3', 2], ['2', 1], ['1', 0]] as [string, number][]).map(([star, pct]) => (
                <View key={star} style={styles.ratingItem}>
                  <Text style={styles.ratingStar}>{star}</Text>
                  <Ionicons name="star" size={11} color={COLORS.goldBright} />
                  <View style={styles.ratingTrack}><View style={[styles.ratingFill, { width: `${pct}%` }]} /></View>
                  <Text style={styles.ratingPct}>{pct}%</Text>
                </View>
              ))}
            </View>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Senior → Expert (2 of 3 met)</Text>
            <View style={styles.checklistRow}><Ionicons name="checkmark-circle" size={16} color={COLORS.green} /><Text style={styles.bodyText}>Calls 860 / 500 target</Text></View>
            <View style={styles.checklistRow}><Ionicons name="checkmark-circle" size={16} color={COLORS.green} /><Text style={styles.bodyText}>Rating 4.7 / 4.6</Text></View>
            <View style={styles.checklistRow}><Ionicons name="ellipse-outline" size={16} color={COLORS.primary} /><Text style={styles.bodyText}>Avg duration 7m 50s / 8m</Text></View>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Top 3% this week (Priority score)</Text>
            <View style={styles.scoreRow}>
              {[['Rating', 40], ['Avg call', 20], ['Calls', 20], ['Repeat', 20]].map(([label, pct]) => (
                <View key={String(label)} style={styles.scoreItem}>
                  <View style={styles.scoreCircle}><Text style={styles.scorePct}>{pct}%</Text></View>
                  <Text style={styles.scoreLabel}>{label}</Text>
                </View>
              ))}
            </View>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Recent reviews</Text>
            {reviews.length === 0 ? (
              <Text style={[styles.mutedText, { marginTop: 8 }]}>No ratings received yet.</Text>
            ) : reviews.slice(0, 5).map((r) => {
              const ini = String(r.userName || 'U').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
              return (
                <View key={r.id} style={styles.reviewItem}>
                  <View style={styles.reviewAvatar}><Text style={styles.reviewInitials}>{ini}</Text></View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.bodyTextStrong}>{String(r.userName || 'User')}</Text>
                      <Ionicons name="star" size={12} color={COLORS.goldBright} />
                      <Text style={styles.bodyTextStrong}>{Number(r.rating).toFixed(1)}</Text>
                      <Text style={styles.mutedText}>• {formatDate(r.createdAt)}</Text>
                    </View>
                    <Text style={styles.mutedText}>{String(r.review || '')}</Text>
                  </View>
                </View>
              );
            })}
          </Card>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TopBar
        title="AstroConnect"
        rightText={tab === 'Home' ? 'Incoming' : undefined}
        onRightPress={() => { void consultationService.getQueue().then((r) => setWaiting(r.items)).catch((e) => showError(e)); setScreen('incoming'); }}
      />
      <ScrollView contentContainerStyle={[styles.scrollWithNav, { padding: 12, paddingBottom: 20 }]}>
        {tab === 'Home' && (
          <>
            {/* Compact Luxury Light-Orange Hero Banner */}
            <View style={styles.astroHeroBanner}>
              <View style={styles.astroHeroTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.astroHeroGreeting}>Namaste, {profile?.name || 'Astrologer'}</Text>
                  <View style={styles.astroHeroMetaRow}>
                    <Ionicons name="trophy" size={12} color="#D97706" />
                    <Text style={styles.astroHeroMeta}>{String(profile?.level || 'Expert')} • {String(profile?.expertId || profile?.id || '')}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => void patchAvailability({ online: !isOnline })}
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: isOnline ? COLORS.greenSoft : COLORS.redSoft,
                      borderColor: isOnline ? COLORS.greenBorder : COLORS.redBorder,
                    },
                  ]}
                  activeOpacity={0.8}
                >
                  <View style={[styles.statusDot, { backgroundColor: isOnline ? COLORS.green : COLORS.red }]} />
                  <Text style={{ color: isOnline ? COLORS.green : COLORS.red, fontWeight: '800', fontSize: 10 }}>
                    {isOnline ? 'ONLINE' : 'OFFLINE'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* 3 Compact Live KPIs */}
              <View style={styles.astroKpiRow}>
                <View style={styles.astroKpiTile}>
                  <Text style={styles.astroKpiVal}>₹{Number(earnings?.total || 0).toFixed(0)}</Text>
                  <Text style={styles.astroKpiLbl}>30d earnings</Text>
                </View>
                <View style={styles.astroKpiTile}>
                  <Text style={styles.astroKpiVal}>{Number(performance?.rating || profile?.rating || 0).toFixed(1)} ★</Text>
                  <Text style={styles.astroKpiLbl}>Rating</Text>
                </View>
                <View style={styles.astroKpiTile}>
                  <Text style={styles.astroKpiVal}>{Number(performance?.lifetimeCalls || 0).toLocaleString('en-IN')}</Text>
                  <Text style={styles.astroKpiLbl}>Calls</Text>
                </View>
              </View>
            </View>

            {/* Quick Action Pills */}
            <View style={[styles.btnRow, { marginTop: 0, marginBottom: 10 }]}>
              <Pressable onPress={() => setScreen('notifications')} style={({ pressed }) => [styles.actionChipBtn, { paddingVertical: 8 }, pressed && { opacity: 0.7 }]}>
                <Ionicons name="notifications-outline" size={15} color={COLORS.primary} />
                <Text style={[styles.textBtnText, { fontSize: 12 }]}>Notifications</Text>
              </Pressable>
              <Pressable onPress={() => setScreen('performance')} style={({ pressed }) => [styles.actionChipBtn, { paddingVertical: 8 }, pressed && { opacity: 0.7 }]}>
                <Ionicons name="stats-chart-outline" size={15} color={COLORS.primary} />
                <Text style={[styles.textBtnText, { fontSize: 12 }]}>Performance</Text>
              </Pressable>
            </View>

            {/* Compact Online Modes Card */}
            <Card style={{ padding: 11, marginBottom: 10 }}>
              <View style={[styles.toggleRow, { marginBottom: 8 }]}>
                <Text style={[styles.cardTitle, { fontSize: 14 }]}>Consultation modes</Text>
                <Text style={[styles.mutedText, { fontSize: 11, marginTop: 0 }]}>Tap to toggle</Text>
              </View>
              <View style={styles.modeRow}>
                <TouchableOpacity onPress={() => void patchAvailability({ audio: !audioOn })} style={[styles.modeBtn, { paddingVertical: 9 }, audioOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                  <Ionicons name="call" size={16} color={audioOn ? COLORS.primary : COLORS.muted} />
                  <Text style={[styles.modeLabel, { fontSize: 11, marginTop: 2 }, audioOn && styles.modeLabelOn]}>Audio</Text>
                  <Text style={[styles.modeState, { fontSize: 9 }]}>{audioOn ? 'ON' : 'OFF'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => void patchAvailability({ chat: !chatOn })} style={[styles.modeBtn, { paddingVertical: 9 }, chatOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                  <Ionicons name="chatbubbles" size={16} color={chatOn ? COLORS.primary : COLORS.muted} />
                  <Text style={[styles.modeLabel, { fontSize: 11, marginTop: 2 }, chatOn && styles.modeLabelOn]}>Chat</Text>
                  <Text style={[styles.modeState, { fontSize: 9 }]}>{chatOn ? 'ON' : 'OFF'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => void patchAvailability({ video: !videoOn })} style={[styles.modeBtn, { paddingVertical: 9 }, videoOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                  <Ionicons name="videocam" size={16} color={videoOn ? COLORS.primary : COLORS.muted} />
                  <Text style={[styles.modeLabel, { fontSize: 11, marginTop: 2 }, videoOn && styles.modeLabelOn]}>Video</Text>
                  <Text style={[styles.modeState, { fontSize: 9 }]}>{videoOn ? 'ON' : 'OFF'}</Text>
                </TouchableOpacity>
              </View>
            </Card>

            {/* Compact Waiting List Card */}
            <Card style={{ padding: 11, marginBottom: 6 }}>
              <View style={styles.toggleRow}>
                <Text style={[styles.cardTitle, { fontSize: 14 }]}>Waiting list</Text>
                <View style={styles.waitCountPill}>
                  <Text style={styles.waitCountText}>{waiting.length} waiting</Text>
                </View>
              </View>
              {waiting.length === 0 ? (
                <Text style={[styles.mutedText, { marginTop: 6 }]}>No users waiting right now.</Text>
              ) : waiting.map((w) => {
                const name = String(w.userName || 'User');
                return (
                  <View key={w.id} style={[styles.waitItem, { paddingTop: 9, marginTop: 8 }]}>
                    <View style={styles.waitAvatar}>
                      <Text style={styles.waitAvatarText}>{name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.bodyTextStrong, { fontSize: 13 }]}>{name}</Text>
                      <Text style={[styles.mutedText, { fontSize: 11, marginTop: 0 }]}>{String(w.topic || 'General')} • {String(w.mode || 'AUDIO')} • {formatDate(w.requestedAt)}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 5 }}>
                      <TouchableOpacity onPress={() => acceptIncoming(w)} disabled={busy} style={[styles.waitActionBtn, { backgroundColor: COLORS.green, paddingHorizontal: 10, paddingVertical: 7 }]} activeOpacity={0.85}>
                        <Text style={styles.primaryBtnTextSm}>Accept</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => rejectIncoming(w)} style={[styles.waitActionBtn, { backgroundColor: COLORS.red, paddingHorizontal: 10, paddingVertical: 7 }]} activeOpacity={0.85}>
                        <Text style={styles.primaryBtnTextSm}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </Card>
          </>
        )}

        {tab === 'Calls' && (
          <>
            <Text style={styles.pageTitle}>{t.consultation.call}</Text>
            <View style={styles.chipRow}>
              {(['All', 'Audio', 'Chat', 'Video'] as const).map((c) => (
                <TouchableOpacity key={c} onPress={() => setCallFilter(c)} style={[styles.chip, callFilter === c && styles.chipActive]} activeOpacity={0.75}>
                  <Text style={[styles.chipText, callFilter === c && styles.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {activeConsultation && (callFilter === 'All' || String(activeConsultation.mode).toLowerCase() === callFilter.toLowerCase()) && (
              <Card style={{ backgroundColor: '#FFE8C2', borderColor: '#F5C478', borderWidth: 1.5 }}>
                <View style={styles.sectionHeaderRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={styles.liveDot} />
                    <Text style={{ color: '#C2410C', fontWeight: '800', fontSize: 13 }}>Active {String(activeConsultation.mode).toLowerCase()} consultation</Text>
                  </View>
                </View>
                <Text style={{ color: '#451A03', fontSize: 16, fontWeight: '800', marginBottom: 10 }}>
                  {String(activeConsultation.userName || 'User')}  •  {String(activeConsultation.topic || 'General')}
                </Text>
                <TouchableOpacity onPress={() => setScreen('console')} style={styles.offerHeroBtn} activeOpacity={0.85}>
                  <Text style={styles.offerHeroBtnText}>Return to console</Text>
                  <Ionicons name="arrow-forward" size={14} color={COLORS.white} />
                </TouchableOpacity>
              </Card>
            )}
            {callHistory.filter((c) => callFilter === 'All' || String(c.mode).toLowerCase() === callFilter.toLowerCase()).map((c) => (
              <Card key={c.id} style={styles.txCard}>
                <IconBadge name={c.mode === 'CHAT' ? 'chatbubbles' : c.mode === 'VIDEO' ? 'videocam' : 'call'} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{String(c.userName || 'User')} • {String(c.mode === 'CHAT' ? 'Chat' : c.mode === 'VIDEO' ? 'Video' : 'Audio')}</Text>
                  <Text style={styles.mutedText}>{formatDate(c.createdAt)} - {Math.round(Number(c.durationSeconds || 0) / 60)}m</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.bodyTextStrong}>Rs {Number(c.astrologerEarning || 0).toFixed(2)}</Text>
                  {c.rating != null ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                      <Ionicons name="star" size={11} color={COLORS.goldBright} />
                      <Text style={styles.mutedText}>{Number(c.rating).toFixed(1)}</Text>
                    </View>
                  ) : null}
                </View>
              </Card>
            ))}
          </>
        )}

        {tab === 'Earnings' && (
          <>
            <View style={styles.obsidianHero}>
              <Text style={styles.heroLabel}>EARNINGS (30D)</Text>
              <Text style={styles.heroAmount}>Rs {Number(earnings?.total || 0).toFixed(2)}</Text>
              <Text style={styles.heroSub}>Level: {String(profile?.level || 'Expert')} • {Number(earnings?.count || 0)} sessions in {String(earnings?.range || '30d')}</Text>
            </View>
            <Card>
              <Text style={[styles.cardTitle, { marginBottom: 8 }]}>Recent sessions</Text>
              {callHistory.slice(0, 8).map((c) => (
                <View key={c.id} style={styles.breakdownRow}>
                  <Text style={styles.bodyText}>{formatDate(c.createdAt)}</Text>
                  <Text style={styles.mutedText}>{Math.round(Number(c.durationSeconds || 0) / 60)}m</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Ionicons name="star" size={11} color={COLORS.goldBright} />
                    <Text style={styles.bodyTextStrong}>{c.rating != null ? Number(c.rating).toFixed(1) : '-'}</Text>
                  </View>
                  <Text style={[styles.bodyTextStrong, { color: COLORS.green }]}>Rs {Number(c.astrologerEarning || 0).toFixed(2)}</Text>
                </View>
              ))}
              {callHistory.length === 0 ? <Text style={styles.mutedText}>No sessions yet.</Text> : null}
            </Card>
            <View style={styles.btnRow}>
              <TouchableOpacity onPress={() => setScreen('payouts')} style={[styles.halfBtn, { backgroundColor: COLORS.obsidian }]} activeOpacity={0.85}>
                <Text style={styles.primaryBtnTextSm}>Payout details</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.halfBtn, { backgroundColor: COLORS.primary }]} activeOpacity={0.85}>
                <Ionicons name="download-outline" size={15} color={COLORS.white} />
                <Text style={styles.primaryBtnTextSm}>Download PDF</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {tab === 'Profile' && (
          <>
            <Card>
              <View style={styles.profileHeaderRow}>
                <View>
                  <Text style={styles.cardTitle}>{profileForm.name || profile?.name || 'Astrologer'}</Text>
                  <Text style={styles.mutedText}>{String(profile?.level || 'Expert')}  •  ID: {String(profile?.expertId || profile?.id || '')}</Text>
                </View>
                <TouchableOpacity onPress={() => setEditingProfile((v) => !v)} style={styles.editBtn} activeOpacity={0.8}>
                  <Ionicons name={editingProfile ? 'close' : 'create-outline'} size={18} color={COLORS.primaryDark} />
                </TouchableOpacity>
              </View>
              {editingProfile ? (
                <>
                  {([
                    ['name', 'Name'], ['specialities', 'Specialities'], ['languages', 'Languages'], ['experienceYears', 'Experience (years)'], ['bio', 'Bio'],
                  ] as const).map(([key, label]) => (
                    <View key={key}>
                      <Text style={styles.label}>{label}</Text>
                      <TextInput
                        value={profileForm[key]}
                        onChangeText={(v) => setProfileForm({ ...profileForm, [key]: v })}
                        style={styles.input}
                        placeholderTextColor={COLORS.muted}
                      />
                    </View>
                  ))}
                  <View>
                    <Text style={styles.label}>Bank / UPI</Text>
                    <TextInput
                      value={profileForm.bankOrUpi}
                      editable={false}
                      style={[styles.input, { backgroundColor: '#F5EFE0', color: COLORS.muted }]}
                      placeholderTextColor={COLORS.muted}
                    />
                    <Text style={{ fontSize: 11, color: COLORS.muted, marginTop: 4, marginBottom: 6 }}>
                      To edit this field, please contact the AstroConnect team.
                    </Text>
                  </View>
                  <TouchableOpacity onPress={saveProfile} disabled={busy} style={styles.primaryBtn} activeOpacity={0.85}>
                    <Text style={styles.primaryBtnText}>{busy ? t.common.loading : t.common.save}</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={{ marginTop: 8, gap: 3 }}>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Specialities: </Text>{profileForm.specialities}</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Languages: </Text>{profileForm.languages}</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Experience: </Text>{profileForm.experienceYears} years</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Bio: </Text>{profileForm.bio}</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Bank / UPI: </Text>{profileForm.bankOrUpi}</Text>
                </View>
              )}
            </Card>
            <Card style={{ paddingVertical: 6 }}>
              {[
                { label: 'Availability / Schedule', icon: 'calendar-outline' as const, onPress: () => setScreen('availability') },
                { label: 'Remedies & Quotations', icon: 'flame-outline' as const, onPress: () => setScreen('remedies') },
                { label: t.tabs.wallet, icon: 'wallet-outline' as const, onPress: () => setScreen('payouts') },
                { label: 'Performance / Reviews', icon: 'stats-chart-outline' as const, onPress: () => setScreen('performance') },
                { label: t.auth.selectLanguage, value: LANGUAGE_LABELS[language], icon: 'globe-outline' as const, onPress: () => { setPendingLanguage(language); setShowLanguageModal(true); } },
                { label: t.profile.helpSupport, icon: 'help-circle-outline' as const, onPress: () => setScreen('support') },
              ].map((m, idx, arr) => (
                <TouchableOpacity key={m.label} onPress={m.onPress} style={[styles.menuRow, idx === arr.length - 1 && { borderBottomWidth: 0 }]} activeOpacity={0.7}>
                  <IconBadge name={m.icon} size={34} iconSize={16} />
                  <Text style={[styles.menuLabel, { flex: 1 }]}>{m.label}</Text>
                  {'value' in m && m.value ? <Text style={{ fontSize: 12, color: COLORS.muted, marginRight: 4 }}>{m.value}</Text> : null}
                  <Ionicons name="chevron-forward" size={16} color={COLORS.muted} />
                </TouchableOpacity>
              ))}
            </Card>
            <TouchableOpacity onPress={onLogout} style={styles.logoutBtn} activeOpacity={0.85}>
              <Ionicons name="log-out-outline" size={18} color={COLORS.red} />
              <Text style={styles.logoutBtnText}>{t.auth.logout}</Text>
            </TouchableOpacity>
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
          </>
        )}
      </ScrollView>
      <BottomNav
        tabs={['Home', 'Calls', 'Earnings', 'Profile']}
        labels={{
          Home: t.tabs.home,
          Calls: t.consultation.call,
          Earnings: t.tabs.wallet,
          Profile: t.tabs.profile,
        }}
        active={tab}
        onSelect={(nextTab) => { setTab(nextTab); setScreen('main'); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 16, paddingBottom: 32 },
  scrollWithNav: { padding: 16, paddingBottom: 36 },
  endedContainer: { flex: 1, justifyContent: 'center', backgroundColor: COLORS.bg, padding: 24 },
  pageTitle: { fontSize: 23, fontWeight: '800', color: COLORS.text, marginBottom: 10, letterSpacing: -0.3 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 10 },
  sectionLabel: { fontSize: 11, fontWeight: '800', color: COLORS.muted, letterSpacing: 0.8, marginBottom: 8 },
  seeAllText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  cardHeaderInline: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  bodyText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3, lineHeight: 19 },
  bodyTextStrong: { fontSize: 13, color: COLORS.text, fontWeight: '700' },
  mutedText: { fontSize: 12, color: COLORS.muted, marginTop: 2, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginTop: 10, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    padding: 12,
    color: COLORS.text,
    marginBottom: 4,
  },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },
  bigAmount: { fontSize: 30, fontWeight: '800', color: COLORS.obsidian, marginVertical: 6 },
  obsidianHero: {
    backgroundColor: '#FFE8C2',
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#F5C478',
    ...SHADOWS.card,
  },
  heroLabel: { color: '#92400E', fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  heroAmount: { color: '#7C2D12', fontSize: 32, fontWeight: '800', marginTop: 6 },
  heroSub: { color: '#92400E', fontSize: 12, marginTop: 4 },
  offerHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#EA580C',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  offerHeroBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 12 },

  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 4 },
  statCard: { width: '48%', alignItems: 'center', paddingVertical: 16, marginBottom: 4 },
  statVal: { fontSize: 19, fontWeight: '800', color: COLORS.obsidian, marginTop: 8 },
  statSub: { fontSize: 11, fontWeight: '600', color: COLORS.primary, marginTop: 2 },
  primaryBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 50,
    ...SHADOWS.button,
  },
  primaryBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 14 },
  primaryBtnTextSm: { color: COLORS.white, fontWeight: '800', fontSize: 12 },
  redBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.red,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  outlineBtn: {
    flexDirection: 'row',
    gap: 6,
    padding: 13,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineMiniBtn: { borderWidth: 1, borderColor: COLORS.borderStrong, backgroundColor: COLORS.card },
  outlineBtnText: { color: COLORS.obsidian, fontWeight: '700', fontSize: 13 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  halfBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    minHeight: 44,
  },
  actionChipBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  textBtnText: { color: COLORS.obsidian, fontWeight: '700', fontSize: 13 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  chipActive: { backgroundColor: '#EA580C', borderColor: '#EA580C' },
  chipText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '700' },
  chipTextActive: { color: COLORS.white },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.pill },

  modeRow: { flexDirection: 'row', gap: 8 },
  modeBtn: {
    flex: 1,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  modeBtnOn: { backgroundColor: COLORS.goldSoft, borderColor: COLORS.gold },
  modeBtnOff: { backgroundColor: COLORS.bg, borderColor: COLORS.border },
  modeLabel: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary, marginTop: 4 },
  modeLabelOn: { color: COLORS.primaryDark },
  modeState: { fontSize: 10, fontWeight: '700', color: COLORS.muted, marginTop: 1 },
  modeHint: { fontSize: 9, color: COLORS.muted, marginTop: 1 },

  waitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 10,
  },
  waitActionBtn: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: RADIUS.sm },
  astroHeroBanner: {
    backgroundColor: '#FFE8C2',
    borderRadius: RADIUS.lg,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#F5C478',
    ...SHADOWS.card,
  },
  astroHeroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  astroHeroGreeting: { fontSize: 17, fontWeight: '800', color: '#451A03' },
  astroHeroMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  astroHeroMeta: { fontSize: 11, fontWeight: '700', color: '#92400E' },
  astroKpiRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  astroKpiTile: {
    flex: 1,
    backgroundColor: '#FFFDF7',
    borderWidth: 1,
    borderColor: '#F5D8A8',
    borderRadius: RADIUS.sm,
    paddingVertical: 7,
    alignItems: 'center',
  },
  astroKpiVal: { fontSize: 14, fontWeight: '800', color: '#7C2D12' },
  astroKpiLbl: { fontSize: 10, fontWeight: '600', color: '#92400E', marginTop: 1 },
  waitCountPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F5C478',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  waitCountText: { fontSize: 10, fontWeight: '800', color: '#9A3412' },
  waitAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waitAvatarText: { fontSize: 12, fontWeight: '800', color: '#7C2D12' },

  incomingContainer: { flex: 1, backgroundColor: '#FFF6E5', justifyContent: 'center', alignItems: 'center', padding: 24 },
  incomingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F5C478',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    marginBottom: 24,
  },
  incomingHeader: { color: '#9A3412', fontSize: 12, fontWeight: '800' },
  avatarRing: {
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 2,
    borderColor: '#F59E0B',
    backgroundColor: '#FFE8C2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  avatarInner: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: '#FFFDF7',
    borderWidth: 2.5,
    borderColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { color: '#7C2D12', fontSize: 30, fontWeight: '800' },
  incomingName: { color: '#451A03', fontSize: 24, fontWeight: '800' },
  incomingMeta: { color: '#92400E', fontSize: 13, marginTop: 6, textAlign: 'center' },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F5C478',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    marginTop: 14,
  },
  incomingTimer: { color: '#C2410C', fontSize: 13, fontWeight: '800' },
  incomingHint: { color: '#92400E', fontSize: 12, textAlign: 'center', marginTop: 16, maxWidth: 260 },
  incomingActions: { flexDirection: 'row', gap: 40, marginTop: 34 },
  circleBtn: { width: 68, height: 68, borderRadius: 34, justifyContent: 'center', alignItems: 'center', ...SHADOWS.elevated },
  circleBtnLabel: { color: '#78350F', fontSize: 12, fontWeight: '700' },

  liveHeaderWrap: { backgroundColor: '#FFE8C2', paddingTop: 16, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F5C478' },
  liveHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' },
  liveTitle: { color: '#451A03', fontWeight: '800', fontSize: 14, flex: 1 },
  liveTimePill: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#F5C478', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  liveTime: { color: '#C2410C', fontWeight: '800', fontSize: 13 },
  liveSubBar: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  liveSubText: { color: '#92400E', fontSize: 11, fontWeight: '600' },

  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgElevated,
    padding: 4,
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: RADIUS.sm, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: '#EA580C' },
  segmentText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  segmentTextActive: { color: COLORS.white },

  kundaliBox: { backgroundColor: COLORS.goldSoft, padding: 14, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.goldBorder, marginTop: 10 },
  kundaliText: { fontSize: 13, color: COLORS.obsidian, fontWeight: '700', marginVertical: 2 },
  inlineNotice: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  viewOnlyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  viewOnlyText: { color: COLORS.red, fontSize: 10, fontWeight: '800' },
  aiDetailList: { marginTop: 6, gap: 4 },
  waPreviewBox: { backgroundColor: COLORS.greenSoft, borderWidth: 1, borderColor: COLORS.greenBorder, padding: 12, borderRadius: RADIUS.md, marginTop: 10 },
  textArea: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    padding: 12,
    height: 110,
    textAlignVertical: 'top',
    marginTop: 8,
    color: COLORS.text,
  },
  consoleFooter: { padding: 14, backgroundColor: COLORS.card, borderTopWidth: 1, borderTopColor: COLORS.border, alignItems: 'center' },
  successCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.greenSoft,
    borderWidth: 2,
    borderColor: COLORS.greenBorder,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  notifCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  supportRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  txCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  profileHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    marginTop: 4,
  },
  logoutBtnText: { color: COLORS.red, fontWeight: '800', fontSize: 14 },

  weekRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 14 },
  weekItem: { alignItems: 'center', gap: 4 },
  weekBar: { width: 18, backgroundColor: COLORS.primary, borderRadius: 6 },
  weekDay: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  weekVal: { fontSize: 11, color: COLORS.text, fontWeight: '700' },
  ratingRow: { marginTop: 10 },
  ratingItem: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  ratingStar: { width: 12, fontSize: 12, color: COLORS.text, fontWeight: '700' },
  ratingTrack: { flex: 1, height: 8, backgroundColor: COLORS.bgElevated, borderRadius: 4, overflow: 'hidden' },
  ratingFill: { height: '100%', backgroundColor: COLORS.goldBright, borderRadius: 4 },
  ratingPct: { width: 34, textAlign: 'right', fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  checklistRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  scoreItem: { alignItems: 'center', flex: 1 },
  scoreCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 2,
    borderColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scorePct: { color: COLORS.obsidian, fontWeight: '800', fontSize: 13 },
  scoreLabel: { fontSize: 10, color: COLORS.muted, marginTop: 5, textAlign: 'center', fontWeight: '600' },
  reviewItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFE8C2',
    borderWidth: 1,
    borderColor: '#F5C478',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewInitials: { color: '#7C2D12', fontWeight: '800', fontSize: 12 },
});
