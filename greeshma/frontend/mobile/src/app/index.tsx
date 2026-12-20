import React, { useEffect, useState } from 'react';
import { BackHandler, View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';

type Role = 'USER' | 'ASTROLOGER';
type Screen =
  | 'auth' | 'signup' | 'astro_pending'
  | 'user_home' | 'user_kundali' | 'user_wallet' | 'user_history' | 'user_remedies' | 'user_astrologers'
  | 'astro_home' | 'astro_availability' | 'astro_earnings' | 'astro_ratings' | 'astro_live' | 'astro_remedies';

const API = 'http://192.168.1.3:5000/api';

export default function App() {
  const [role, setRole] = useState<Role>('USER');
  const [mobile, setMobile] = useState('9999999999');
  const [otp, setOtp] = useState('123456');
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [screen, setScreen] = useState<Screen>('auth');
  const [loading, setLoading] = useState(false);
  const [signupForm, setSignupForm] = useState<any>({
    name: '', email: '', experienceYears: '1', languages: 'Telugu, Hindi, English',
    specialities: 'Career, Marriage', certificates: '', gender: 'Female',
    dob: '', birthTime: '', birthPlace: '',
  });
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [availability, setAvailability] = useState<any>({ isOnline: false, audioEnabled: true, chatEnabled: true, videoEnabled: false });
  const [earnings, setEarnings] = useState<any>(null);
  const [activeConsultation, setActiveConsultation] = useState<any>(null);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [quoteForm, setQuoteForm] = useState<any>({ userId: '', poojaName: 'Shani Shanti Pooja', amount: '2100' });
  const [summaryForm, setSummaryForm] = useState<any>({ category: 'Career', isSolved: false, notes: '' });
  const [now, setNow] = useState(Date.now());

  const request = async (path: string, options: any = {}) => {
    const headers: any = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API}${path}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  const setSignupField = (key: string, value: string) => setSignupForm((prev: any) => ({ ...prev, [key]: value }));
  const list = (value: string) => value.split(',').map((x) => x.trim()).filter(Boolean);

  const finishAuth = (data: any) => {
    setToken(data.token);
    setProfile(data.profile);
    setRole(data.role);
    if (data.role === 'ASTROLOGER' && data.profile?.status !== 'ACTIVE') setScreen('astro_pending');
    else setScreen(data.role === 'ASTROLOGER' ? 'astro_home' : 'user_home');
  };

  const sendOtp = async () => {
    setLoading(true);
    try {
      const data = await request('/auth/send-otp', { method: 'POST', body: JSON.stringify({ mobile, role }) });
      Alert.alert('OTP', data.message);
    } catch (e: any) { Alert.alert('OTP', e.message); }
    finally { setLoading(false); }
  };

  const login = async () => {
    setLoading(true);
    try {
      const data = await request('/auth/login', { method: 'POST', body: JSON.stringify({ mobile, otp, role }) });
      finishAuth(data);
    } catch (e: any) { Alert.alert('Login', e.message); }
    finally { setLoading(false); }
  };

  const signup = async () => {
    setLoading(true);
    try {
      const body: any = { mobile, otp, role, name: signupForm.name };
      if (role === 'USER') {
        body.dob = signupForm.dob;
        body.birthTime = signupForm.birthTime;
        body.birthPlace = signupForm.birthPlace;
        body.gender = signupForm.gender;
      } else {
        body.email = signupForm.email;
        body.experienceYears = Number(signupForm.experienceYears || 1);
        body.languages = list(signupForm.languages);
        body.specialities = list(signupForm.specialities);
        body.certificates = list(signupForm.certificates);
        body.termsAccepted = termsAccepted;
      }
      const data = await request('/auth/signup', { method: 'POST', body: JSON.stringify(body) });
      finishAuth(data);
      if (data.role === 'ASTROLOGER') Alert.alert('Application submitted', data.message);
    } catch (e: any) { Alert.alert('Signup', e.message); }
    finally { setLoading(false); }
  };

  const logout = () => {
    setToken(null); setProfile(null); setEarnings(null); setActiveConsultation(null); setQuotes([]); setScreen('auth');
  };

  const goHome = () => setScreen(role === 'ASTROLOGER' ? 'astro_home' : 'user_home');

  const loadAstrologerData = async () => {
    const me = await request('/astrologers/me');
    const money = await request('/astrologers/me/earnings');
    const sent = await request('/remedies/sent');
    setProfile(me);
    setEarnings(money);
    setQuotes(sent || []);
    setAvailability({ isOnline: !!me.isOnline, audioEnabled: !!me.audioEnabled, chatEnabled: !!me.chatEnabled, videoEnabled: !!me.videoEnabled });
  };

  const loadActiveConsultation = async () => {
    const data = await request('/consultations/active');
    setActiveConsultation(data);
    if (data?.user?.id) setQuoteForm((prev: any) => ({ ...prev, userId: data.user.id }));
  };

  useEffect(() => {
    const onBack = () => {
      if (screen === 'auth' || screen === 'signup' || screen === 'astro_pending') return false;
      if (screen === 'user_home' || screen === 'astro_home') { logout(); return true; }
      setScreen(role === 'ASTROLOGER' ? 'astro_home' : 'user_home');
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [screen, role, token]);

  useEffect(() => {
    if (!token || role !== 'ASTROLOGER') return;
    if (!['astro_home', 'astro_availability', 'astro_earnings', 'astro_ratings', 'astro_remedies'].includes(screen)) return;
    loadAstrologerData().catch((e: any) => Alert.alert('Astrologer data', e.message));
  }, [token, role, screen]);

  useEffect(() => {
    if (screen === 'astro_live' && token) loadActiveConsultation().catch((e: any) => Alert.alert('Live call', e.message));
  }, [screen, token]);

  useEffect(() => {
    if (screen !== 'astro_live') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [screen]);

  const toggleAvailability = async (key: string) => {
    const next = { ...availability, [key]: !availability[key] };
    setAvailability(next);
    try {
      const me = await request('/astrologers/me/availability', { method: 'PATCH', body: JSON.stringify(next) });
      setProfile(me);
    } catch (e: any) { Alert.alert('Availability', e.message); }
  };

  const saveSummary = async (freeRemedy: boolean) => {
    if (!activeConsultation) { Alert.alert('Live call', 'No active consultation.'); return; }
    try {
      await request(`/consultations/${activeConsultation.id}/summary`, {
        method: 'POST',
        body: JSON.stringify({
          aiSummary: freeRemedy ? '' : summaryForm.notes,
          category: summaryForm.category,
          isSolved: summaryForm.isSolved,
          astrologerNotes: summaryForm.notes,
        }),
      });
      Alert.alert('Saved', freeRemedy ? 'Free remedy shared in the consultation notes.' : 'Summary saved for the next astrologer.');
    } catch (e: any) { Alert.alert('Save', e.message); }
  };

  const createQuote = async () => {
    if (!activeConsultation) { Alert.alert('Live call', 'Start an active consultation before sending a quote.'); return; }
    try {
      const data = await request('/remedies/quote', {
        method: 'POST',
        body: JSON.stringify({
          userId: quoteForm.userId || activeConsultation.user.id,
          consultationId: activeConsultation.id,
          poojaName: quoteForm.poojaName,
          amount: Number(quoteForm.amount),
        }),
      });
      setQuotes((prev) => [data.quotation, ...prev]);
      Alert.alert('Quotation sent', data.message);
    } catch (e: any) { Alert.alert('Quotation', e.message); }
  };

  const endCall = async () => {
    if (!activeConsultation) return;
    try {
      await request(`/consultations/${activeConsultation.id}/end`, { method: 'POST' });
      setActiveConsultation(null);
      Alert.alert('Call ended', 'Kundali and AI history are now hidden.');
      setScreen('astro_home');
    } catch (e: any) { Alert.alert('End call', e.message); }
  };

  if (screen === 'auth') {
    return (
      <ScrollView contentContainerStyle={s.auth} keyboardShouldPersistTaps="handled">
        <Text style={s.brand}>AstroConnect</Text>
        <Text style={s.sub}>Talk to verified astrologers in minutes</Text>
        <Text style={s.fieldLabel}>Welcome back</Text>
        <RoleDropdown value={role} onChange={setRole} />
        <TextInput value={mobile} onChangeText={setMobile} placeholder="Mobile number" placeholderTextColor="#94a3b8" keyboardType="phone-pad" style={s.input} />
        <TextInput value={otp} onChangeText={setOtp} placeholder="6-digit OTP (dev: 123456)" placeholderTextColor="#94a3b8" keyboardType="number-pad" style={s.input} />
        <TouchableOpacity onPress={sendOtp} style={s.secondary} disabled={loading}><Text style={s.secondaryText}>Get OTP</Text></TouchableOpacity>
        <TouchableOpacity onPress={login} style={s.primary} disabled={loading}>
          <Text style={s.primaryText}>{loading ? 'Please wait...' : `Login as ${role}`}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setScreen('signup')} style={s.linkButton}><Text style={s.link}>New here? Signup / Apply as astrologer</Text></TouchableOpacity>
        <Text style={s.hint}>OTP 123456. Backend: {API}</Text>
      </ScrollView>
    );
  }

  if (screen === 'signup') {
    return (
      <ScrollView contentContainerStyle={s.auth} keyboardShouldPersistTaps="handled">
        <Text style={s.brand}>AstroConnect</Text>
        <Text style={s.sub}>{role === 'USER' ? 'Create your account and generate Kundali' : 'Apply as astrologer. Our team verifies every profile.'}</Text>
        <RoleDropdown value={role} onChange={setRole} />
        <TextInput value={mobile} onChangeText={setMobile} placeholder="Mobile number" placeholderTextColor="#94a3b8" keyboardType="phone-pad" style={s.input} />
        <TextInput value={otp} onChangeText={setOtp} placeholder="6-digit OTP (dev: 123456)" placeholderTextColor="#94a3b8" keyboardType="number-pad" style={s.input} />
        <TouchableOpacity onPress={sendOtp} style={s.secondary} disabled={loading}><Text style={s.secondaryText}>Get OTP</Text></TouchableOpacity>
        <Text style={s.fieldLabel}>Full name</Text>
        <TextInput value={signupForm.name} onChangeText={(v) => setSignupField('name', v)} placeholder="Full name" placeholderTextColor="#94a3b8" style={s.input} />
        {role === 'USER' ? (
          <>
            <TextInput value={signupForm.dob} onChangeText={(v) => setSignupField('dob', v)} placeholder="Date of birth (YYYY-MM-DD)" placeholderTextColor="#94a3b8" style={s.input} />
            <TextInput value={signupForm.birthTime} onChangeText={(v) => setSignupField('birthTime', v)} placeholder="Time of birth (06:42)" placeholderTextColor="#94a3b8" style={s.input} />
            <TextInput value={signupForm.birthPlace} onChangeText={(v) => setSignupField('birthPlace', v)} placeholder="Place of birth" placeholderTextColor="#94a3b8" style={s.input} />
            <TextInput value={signupForm.gender} onChangeText={(v) => setSignupField('gender', v)} placeholder="Gender" placeholderTextColor="#94a3b8" style={s.input} />
          </>
        ) : (
          <>
            <TextInput value={signupForm.email} onChangeText={(v) => setSignupField('email', v)} placeholder="Email" placeholderTextColor="#94a3b8" keyboardType="email-address" style={s.input} />
            <TextInput value={signupForm.experienceYears} onChangeText={(v) => setSignupField('experienceYears', v)} placeholder="Years of experience" placeholderTextColor="#94a3b8" keyboardType="number-pad" style={s.input} />
            <TextInput value={signupForm.languages} onChangeText={(v) => setSignupField('languages', v)} placeholder="Languages (comma separated)" placeholderTextColor="#94a3b8" style={s.input} />
            <TextInput value={signupForm.specialities} onChangeText={(v) => setSignupField('specialities', v)} placeholder="Speciality (Career, Marriage, Health, Shani)" placeholderTextColor="#94a3b8" style={s.input} />
            <TextInput value={signupForm.certificates} onChangeText={(v) => setSignupField('certificates', v)} placeholder="Certificate file names (upload on web)" placeholderTextColor="#94a3b8" style={s.input} />
            <TouchableOpacity onPress={() => setTermsAccepted(!termsAccepted)} style={s.checkRow}>
              <Text style={[s.checkBox, termsAccepted && s.checkBoxOn]}>{termsAccepted ? 'X' : ''}</Text>
              <Text style={s.checkText}>I agree to Terms and consent to call recording for quality.</Text>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity onPress={signup} style={s.primary} disabled={loading}>
          <Text style={s.primaryText}>{loading ? 'Please wait...' : role === 'USER' ? 'Create account' : 'Submit application'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setScreen('auth')} style={s.linkButton}><Text style={s.link}>Back to login</Text></TouchableOpacity>
      </ScrollView>
    );
  }

  if (screen === 'astro_pending') {
    return (
      <ScrollView contentContainerStyle={s.auth}>
        <Text style={s.brand}>Application submitted</Text>
        <Text style={s.sub}>Your application is under review. You can log in once the admin approves it.</Text>
        <Info label="Name" value={profile?.name || '-'} />
        <Info label="Mobile" value={profile?.mobile || mobile} />
        <Info label="Status" value={profile?.status || 'PENDING'} />
        <Text style={s.note}>Admin verifies profiles, assigns level and payout slab before activation.</Text>
        <TouchableOpacity onPress={logout} style={s.primary}><Text style={s.primaryText}>Back to login</Text></TouchableOpacity>
      </ScrollView>
    );
  }

  const Header = ({ title }: { title: string }) => (
    <View style={s.header}>
      <TouchableOpacity onPress={goHome}><Text style={s.back}>← Back</Text></TouchableOpacity>
      <Text style={s.headerTitle}>{title}</Text>
      <TouchableOpacity onPress={logout}><Text style={s.logout}>Logout</Text></TouchableOpacity>
    </View>
  );

  if (screen === 'user_home') return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.header}><Text style={s.brand}>Namaste, {profile?.name || 'User'}</Text><TouchableOpacity onPress={logout}><Text style={s.logout}>Logout</Text></TouchableOpacity></View>
      <View style={s.offer}><Text style={s.offerText}>NEW USER OFFER: First 5 min only Rs 5 (+18% GST)</Text></View>
      <Card title="My Kundali & Shani" body="Lagna/Moon/Rashi + Sade Sati details" onPress={() => setScreen('user_kundali')} />
      <Card title="Consult Astrologers" body="Call / Chat / Video (special). Ranked list" onPress={() => setScreen('user_astrologers')} />
      <Card title="Wallet & Recharge" body={`Balance: Rs ${profile?.walletBalance ?? 0} | Min recharge Rs 50`} onPress={() => setScreen('user_wallet')} />
      <Card title="History & AI Summaries" body="Past consultations, ratings, categories" onPress={() => setScreen('user_history')} />
      <Card title="Remedies & Pooja" body="Free remedies + WhatsApp quotations" onPress={() => setScreen('user_remedies')} />
    </ScrollView>
  );

  if (screen === 'user_kundali') return (
    <ScrollView contentContainerStyle={s.page}><Header title="Kundali & Shani" />
      <Info label="Name" value={profile?.name || '-'} /><Info label="DOB" value={profile?.dob || 'Not set'} />
      <Info label="Birth Time" value={profile?.birthTime || 'Not set'} /><Info label="Birth Place" value={profile?.birthPlace || 'Not set'} />
      <Info label="Kundali" value={displayJson(profile?.kundaliJson, 'Generated on birth details save')} />
      <Info label="Shani / Sade Sati" value={displayJson(profile?.shaniDetails, 'Computed after birth details')} />
      <Text style={s.note}>Full Kundali PDF download is available on the web portal.</Text>
    </ScrollView>
  );

  if (screen === 'user_wallet') return (
    <ScrollView contentContainerStyle={s.page}><Header title="Wallet & Recharge" />
      <Info label="Balance" value={rupee(profile?.walletBalance)} />
      <Info label="GST" value="18% on recharge" /><Info label="Min Recharge" value="Rs 50" />
      <Info label="Base Rate" value="Rs 10/min (user pays). New user: first 5 min = Rs 5" />
      <Text style={s.note}>Low-balance recharge warning appears at 04:00 during new-user calls.</Text>
    </ScrollView>
  );

  if (screen === 'user_astrologers') return (
    <ScrollView contentContainerStyle={s.page}><Header title="Astrologers" />
      <View style={s.card}><Text style={s.cardTitle}>Ranked astrologers</Text><Text style={s.cardText}>Level, rating, rate, Call and Chat actions are served from GET /astrologers.</Text></View>
      <Text style={s.note}>Priority: rating 40%, duration near 8 min 20%, calls 20%, resolution 20%.</Text>
    </ScrollView>
  );

  if (screen === 'user_history') return (
    <ScrollView contentContainerStyle={s.page}><Header title="History & AI Summaries" />
      <View style={s.card}><Text style={s.cardTitle}>Consultation history</Text><Text style={s.cardText}>Duration, GST charge, rating and AI summary appear here after calls.</Text></View>
    </ScrollView>
  );

  if (screen === 'user_remedies') return (
    <ScrollView contentContainerStyle={s.page}><Header title="Remedies & Pooja" />
      <View style={s.card}><Text style={s.cardTitle}>Free Remedy</Text><Text style={s.cardText}>Mantra, fasting and gemstone guidance shared by your astrologer.</Text></View>
      <View style={s.card}><Text style={s.cardTitle}>Paid Pooja Quotation</Text><Text style={s.cardText}>Quote ID, pooja name, amount and WhatsApp pay link appear here.</Text></View>
    </ScrollView>
  );

  const completed = earnings?.consultations || [];
  const todayTotal = completed.filter((c: any) => sameDay(c.endedAt || c.createdAt)).reduce((sum: number, c: any) => sum + Number(c.astrologerEarning || 0), 0);
  const avgMinutes = completed.length ? completed.reduce((sum: number, c: any) => sum + (c.durationSeconds || 0), 0) / completed.length / 60 : 0;

  if (screen === 'astro_home') return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.header}><Text style={s.brand}>Astrologer Portal</Text><TouchableOpacity onPress={logout}><Text style={s.logout}>Logout</Text></TouchableOpacity></View>
      <View style={s.statGrid}>
        <Stat label="Calls attended" value={String(profile?.totalCalls ?? 0)} />
        <Stat label="Avg call duration" value={formatMinutes(profile?.avgCallMinutes ?? avgMinutes)} />
        <Stat label="Rating" value={`${profile?.rating ?? 5}/5`} />
        <Stat label="Today earnings" value={rupee(todayTotal)} />
      </View>
      <Info label="Level" value={profile?.level || 'ASSOCIATE'} />
      <Info label="Priority score" value={String(profile?.priorityScore ?? 0)} />
      <Text style={s.section}>Calls this week</Text>
      <Text style={s.cardText}>{weekBars(completed)}</Text>
      <Text style={s.section}>Priority status</Text>
      <Text style={s.note}>Keep rating above 4.7 and average call near 8 min to hold priority slots.</Text>
      <Text style={s.section}>Recent calls</Text>
      {completed.slice(0, 4).map((c: any) => (
        <View key={c.id} style={s.card}>
          <Text style={s.cardTitle}>{c.user?.name || c.user?.mobile || 'User'} | {rupee(c.astrologerEarning)}</Text>
          <Text style={s.cardText}>{formatMinutes((c.durationSeconds || 0) / 60)} | Rating {c.rating ?? '-'} | {c.category || 'General'}</Text>
        </View>
      ))}
      <Card title="Live Call Console" body="Kundali + AI summary only while connected" onPress={() => setScreen('astro_live')} />
      <Card title="Availability" body={`Audio ${availability.audioEnabled ? 'ON' : 'OFF'} | Chat ${availability.chatEnabled ? 'ON' : 'OFF'} | Video ${availability.videoEnabled ? 'ON' : 'OFF'}`} onPress={() => setScreen('astro_availability')} />
      <Card title="Earnings & Payouts" body="Level slab, monthly total, first-call guarantee" onPress={() => setScreen('astro_earnings')} />
      <Card title="Ratings & Performance" body="Score, level progress, priority" onPress={() => setScreen('astro_ratings')} />
      <Card title="Remedies / Quotations" body="Free remedy and WhatsApp quotation" onPress={() => setScreen('astro_remedies')} />
    </ScrollView>
  );

  if (screen === 'astro_availability') return (
    <ScrollView contentContainerStyle={s.page}><Header title="Availability" />
      <Text style={s.sub}>Online status and consultation modes</Text>
      <ToggleRow label="Online / offline" value={!!availability.isOnline} onPress={() => toggleAvailability('isOnline')} />
      <ToggleRow label="Audio calls" value={!!availability.audioEnabled} onPress={() => toggleAvailability('audioEnabled')} />
      <ToggleRow label="Chat" value={!!availability.chatEnabled} onPress={() => toggleAvailability('chatEnabled')} />
      <ToggleRow label="Video (special users)" value={!!availability.videoEnabled} onPress={() => toggleAvailability('videoEnabled')} />
      <Text style={s.note}>Toggles call PATCH /astrologers/me/availability.</Text>
    </ScrollView>
  );

  if (screen === 'astro_earnings') return (
    <ScrollView contentContainerStyle={s.page}><Header title="Earnings & Payouts" />
      <Info label="Level" value={profile?.level || 'ASSOCIATE'} />
      <Info label="Payout slab" value={slab(profile?.level)} />
      <Info label="This month" value={rupee(earnings?.total || 0)} />
      <Info label="First-call guarantee" value="Rs 10 for first 5 min or longer" />
      <Info label="Payout" value="Weekly / monthly to bank or UPI" />
      <TouchableOpacity onPress={() => Alert.alert('Statement', 'PDF statement download is available on the web console.')} style={s.secondary}><Text style={s.secondaryText}>Download statement PDF</Text></TouchableOpacity>
      {completed.map((c: any) => (
        <View key={c.id} style={s.card}>
          <Text style={s.cardTitle}>{formatDate(c.createdAt)} | {rupee(c.astrologerEarning)}</Text>
          <Text style={s.cardText}>{formatMinutes((c.durationSeconds || 0) / 60)} | Rating {c.rating ?? '-'} | {c.category || 'General'}</Text>
        </View>
      ))}
    </ScrollView>
  );

  if (screen === 'astro_ratings') return (
    <ScrollView contentContainerStyle={s.page}><Header title="Ratings & Performance" />
      <Info label="Average rating" value={`${profile?.rating ?? 5} / 5`} />
      <Info label="Total calls" value={String(profile?.totalCalls ?? 0)} />
      <Info label="Average duration" value={formatMinutes(profile?.avgCallMinutes ?? avgMinutes)} />
      <Info label="Priority score" value={String(profile?.priorityScore ?? 0)} />
      <Text style={s.section}>Level progress</Text>
      <Info label="Calls" value={`${profile?.totalCalls ?? 0} / 500 for Expert`} />
      <Info label="Rating" value={`${profile?.rating ?? 5} / 4.6`} />
      <Info label="Avg duration" value={`${formatMinutes(profile?.avgCallMinutes ?? avgMinutes)} / 8m`} />
      <Text style={s.note}>Score = rating 40% + duration near 8 min 20% + calls 20% + resolution 20%.</Text>
    </ScrollView>
  );

  if (screen === 'astro_live') {
    const c = activeConsultation;
    const user = c?.user || {};
    return (
      <ScrollView contentContainerStyle={s.page}><Header title="Live Call Console" />
        {!c ? (
          <View style={s.card}><Text style={s.cardTitle}>No active call</Text><Text style={s.cardText}>Kundali and AI history appear only while a consultation is ACTIVE.</Text></View>
        ) : (
          <>
            <View style={s.liveBanner}>
              <Text style={s.liveText}>LIVE | {user.name || 'User'} | {c.category || 'General'} | {elapsed(c.startedAt, now)}</Text>
              <Text style={s.note}>Wallet: {rupee(user.walletBalance)} | {user.isNewUserOffer ? 'New-user offer active' : 'Standard rate'}</Text>
            </View>
            <Text style={s.section}>User's Kundali</Text>
            <Info label="Born" value={[user.dob, user.birthTime, user.birthPlace].filter(Boolean).join(', ') || '-'} />
            <Info label="Kundali" value={displayJson(user.kundaliJson, 'Not provided')} />
            <Info label="Shani" value={displayJson(user.shaniDetails, 'Not provided')} />
            <Text style={s.section}>AI summary of past consultations</Text>
            <Text style={s.warning}>VIEW ONLY — visible during call, hidden automatically when the call ends.</Text>
            {(c.pastSummaries || []).length === 0 ? <Text style={s.cardText}>No earlier AI summaries.</Text> : c.pastSummaries.map((p: any) => (
              <View key={p.id} style={s.card}>
                <Text style={s.cardTitle}>{formatDate(p.createdAt)} | {p.astrologer?.name || 'Astrologer'}</Text>
                <Text style={s.cardText}>{p.aiSummary}</Text>
                <Text style={s.cardText}>Category {p.category || '-'} | Status {p.isSolved ? 'solved' : 'open'}</Text>
              </View>
            ))}
            <Text style={s.section}>Notes and remedies</Text>
            <TextInput value={summaryForm.category} onChangeText={(v) => setSummaryForm((prev: any) => ({ ...prev, category: v }))} placeholder="Category" placeholderTextColor="#94a3b8" style={s.input} />
            <TextInput value={summaryForm.notes} onChangeText={(v) => setSummaryForm((prev: any) => ({ ...prev, notes: v }))} placeholder="Type remedy / note..." placeholderTextColor="#94a3b8" style={[s.input, s.multiline]} multiline />
            <TouchableOpacity onPress={() => setSummaryForm((prev: any) => ({ ...prev, isSolved: !prev.isSolved }))} style={s.checkRow}>
              <Text style={[s.checkBox, summaryForm.isSolved && s.checkBoxOn]}>{summaryForm.isSolved ? 'X' : ''}</Text>
              <Text style={s.checkText}>Mark consultation solved</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => saveSummary(true)} style={s.secondary}><Text style={s.secondaryText}>Free remedy</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => saveSummary(false)} style={s.secondary}><Text style={s.secondaryText}>Save AI summary</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => Alert.alert('Call controls', 'Mute / Hold / Chat connect through the telephony integration.')} style={s.secondary}><Text style={s.secondaryText}>Mute | Hold | Chat</Text></TouchableOpacity>
            <TouchableOpacity onPress={endCall} style={s.danger}><Text style={s.primaryText}>End call</Text></TouchableOpacity>
          </>
        )}
      </ScrollView>
    );
  }

  if (screen === 'astro_remedies') return (
    <ScrollView contentContainerStyle={s.page}><Header title="Remedies / Quotations" />
      <Text style={s.section}>Send free remedy</Text>
      <TextInput value={summaryForm.notes} onChangeText={(v) => setSummaryForm((prev: any) => ({ ...prev, notes: v }))} placeholder="Mantra, fasting or gemstone guidance" placeholderTextColor="#94a3b8" style={[s.input, s.multiline]} multiline />
      <TouchableOpacity onPress={() => saveSummary(true)} style={s.secondary}><Text style={s.secondaryText}>Send free remedy</Text></TouchableOpacity>
      <Text style={s.section}>Create pooja quotation</Text>
      <TextInput value={quoteForm.userId} onChangeText={(v) => setQuoteForm((prev: any) => ({ ...prev, userId: v }))} placeholder="User ID (from active call)" placeholderTextColor="#94a3b8" style={s.input} />
      <TextInput value={quoteForm.poojaName} onChangeText={(v) => setQuoteForm((prev: any) => ({ ...prev, poojaName: v }))} placeholder="Pooja name" placeholderTextColor="#94a3b8" style={s.input} />
      <TextInput value={quoteForm.amount} onChangeText={(v) => setQuoteForm((prev: any) => ({ ...prev, amount: v }))} placeholder="Amount" placeholderTextColor="#94a3b8" keyboardType="number-pad" style={s.input} />
      <TouchableOpacity onPress={createQuote} style={s.primary}><Text style={s.primaryText}>Send quotation on WhatsApp</Text></TouchableOpacity>
      <Text style={s.note}>Any astrologer can recommend a pooja. Message includes pooja, amount, quote ID, astrologer name and secure pay link.</Text>
      <Text style={s.section}>Quotation log</Text>
      {quotes.length === 0 ? <Text style={s.cardText}>No quotations sent yet.</Text> : quotes.map((q) => (
        <View key={q.id} style={s.card}>
          <Text style={s.cardTitle}>{q.quoteCode} | {rupee(q.amount)}</Text>
          <Text style={s.cardText}>{q.poojaName} | {q.user?.name || q.userId} | {q.status}</Text>
        </View>
      ))}
    </ScrollView>
  );

  return <View style={s.page}><Text style={s.cardText}>Unknown screen</Text></View>;
}

function RoleDropdown({ value, onChange }: { value: Role; onChange: (role: Role) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.dropdownWrap}>
      <TouchableOpacity style={s.dropdownButton} onPress={() => setOpen(!open)}>
        <Text style={s.inputText}>Role: {value}</Text>
        <Text style={s.chevron}>{open ? '^' : 'v'}</Text>
      </TouchableOpacity>
      {open ? (
        <View style={s.dropdownMenu}>
          {(['USER', 'ASTROLOGER'] as Role[]).map((option) => (
            <TouchableOpacity key={option} style={s.dropdownOption} onPress={() => { onChange(option); setOpen(false); }}>
              <Text style={[s.dropdownOptionText, value === option && s.dropdownOptionActive]}>{option}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Card({ title, body, onPress }: { title: string; body: string; onPress: () => void }) {
  return (<TouchableOpacity style={s.card} onPress={onPress}><Text style={s.cardTitle}>{title}</Text><Text style={s.cardText}>{body}</Text><Text style={s.link}>Open →</Text></TouchableOpacity>);
}

function Info({ label, value }: { label: string; value: string }) {
  return (<View style={s.infoRow}><Text style={s.infoLabel}>{label}</Text><Text style={s.infoValue}>{value}</Text></View>);
}

function Stat({ label, value }: { label: string; value: string }) {
  return (<View style={s.statCard}><Text style={s.statValue}>{value}</Text><Text style={s.statLabel}>{label}</Text></View>);
}

function ToggleRow({ label, value, onPress }: { label: string; value: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={s.toggleRow} onPress={onPress}>
      <Text style={s.cardText}>{label}</Text>
      <Text style={value ? s.toggleOn : s.toggleOff}>{value ? 'ON' : 'OFF'}</Text>
    </TouchableOpacity>
  );
}

function rupee(value: any) {
  return `Rs ${Number(value || 0).toFixed(2)}`;
}

function formatMinutes(value: any) {
  const total = Math.max(0, Math.round(Number(value || 0) * 60));
  return `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, '0')}s`;
}

function elapsed(startedAt: string | undefined, now: number) {
  if (!startedAt) return '00:00';
  const total = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function formatDate(value: any) {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString();
}

function sameDay(value: any) {
  if (!value) return false;
  const d = new Date(value);
  const t = new Date();
  return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
}

function weekBars(items: any[]) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const counts = days.map(() => 0);
  items.forEach((c) => {
    const d = new Date(c.createdAt || c.endedAt);
    if (!Number.isNaN(d.getTime())) counts[d.getDay()] += 1;
  });
  return days.map((d, i) => `${d}:${counts[i]}`).join('   ');
}

function slab(level: any) {
  if (level === 'EXPERT') return 'Rs 6 / min';
  if (level === 'SENIOR') return 'Rs 5 / min';
  return 'Rs 4 / min';
}

function displayJson(value: any, fallback: string) {
  if (!value) return fallback;
  if (typeof value === 'string') return value;
  return Object.entries(value).map(([key, item]) => `${key}: ${typeof item === 'object' ? JSON.stringify(item) : item}`).join(', ') || fallback;
}

const s = StyleSheet.create({
  auth: { flexGrow: 1, justifyContent: 'center', backgroundColor: '#0f0b29', padding: 24 },
  page: { flexGrow: 1, backgroundColor: '#0f0b29', padding: 20, paddingTop: 48 },
  brand: { fontSize: 26, fontWeight: '700', color: '#f5b731', marginBottom: 6 },
  sub: { fontSize: 14, color: '#cbd5e1', marginBottom: 20 },
  fieldLabel: { color: '#cbd5e1', marginBottom: 6, marginTop: 6, fontWeight: '600' },
  dropdownWrap: { marginBottom: 12, position: 'relative' },
  dropdownButton: { backgroundColor: '#1e1b4b', borderRadius: 8, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dropdownMenu: { backgroundColor: '#312e81', borderRadius: 8, marginTop: 4, overflow: 'hidden', zIndex: 5 },
  dropdownOption: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#4338ca' },
  dropdownOptionText: { color: '#cbd5e1', fontWeight: '600' },
  dropdownOptionActive: { color: '#f5b731' },
  inputText: { color: '#fff' },
  chevron: { color: '#cbd5e1' },
  input: { backgroundColor: '#1e1b4b', color: '#fff', padding: 12, borderRadius: 8, marginBottom: 12 },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  primary: { backgroundColor: '#f5b731', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  primaryText: { color: '#0f0b29', fontWeight: '700', fontSize: 15 },
  secondary: { backgroundColor: '#4338ca', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  secondaryText: { color: '#fff', fontWeight: '600' },
  danger: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  hint: { color: '#64748b', marginTop: 16, fontSize: 12, textAlign: 'center' },
  linkButton: { alignItems: 'center', padding: 12 },
  link: { color: '#f5b731', marginTop: 8, fontWeight: '600' },
  checkRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  checkBox: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: '#94a3b8', color: '#fff', textAlign: 'center', fontWeight: '700' },
  checkBoxOn: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  checkText: { color: '#cbd5e1', marginLeft: 10, flex: 1, fontSize: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { color: '#fff', fontWeight: '700', fontSize: 16, flex: 1, textAlign: 'center' },
  back: { color: '#f5b731', fontWeight: '600', width: 70 },
  logout: { color: '#f87171', fontWeight: '600', width: 70, textAlign: 'right' },
  offer: { backgroundColor: '#fef3c7', padding: 14, borderRadius: 10, marginBottom: 14 },
  offerText: { color: '#92400e', fontWeight: '700' },
  card: { backgroundColor: '#1a1446', padding: 16, borderRadius: 10, marginBottom: 12 },
  cardTitle: { color: '#fff', fontWeight: '700', fontSize: 16, marginBottom: 4 },
  cardText: { color: '#cbd5e1', fontSize: 13, marginTop: 2 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#1e1b4b' },
  infoLabel: { color: '#94a3b8', flex: 1 },
  infoValue: { color: '#fff', fontWeight: '600', flex: 2, textAlign: 'right' },
  note: { color: '#94a3b8', fontSize: 12, marginTop: 12, lineHeight: 18 },
  warning: { color: '#fbbf24', fontSize: 12, marginTop: 8, lineHeight: 18 },
  section: { color: '#f5b731', fontSize: 14, fontWeight: '700', marginTop: 18, marginBottom: 8 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  statCard: { backgroundColor: '#1a1446', padding: 14, borderRadius: 10, width: '47%' },
  statValue: { color: '#fff', fontSize: 20, fontWeight: '700' },
  statLabel: { color: '#94a3b8', fontSize: 12, marginTop: 4 },
  toggleRow: { backgroundColor: '#1a1446', padding: 16, borderRadius: 10, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleOn: { color: '#4ade80', fontWeight: '700' },
  toggleOff: { color: '#f87171', fontWeight: '700' },
  liveBanner: { backgroundColor: '#7f1d1d', padding: 14, borderRadius: 10, marginBottom: 12 },
  liveText: { color: '#fff', fontWeight: '700' },
});
