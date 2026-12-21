import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, BackHandler } from 'react-native';
import { COLORS } from '../../theme/colors';
import { TopBar, Card, BottomNav } from '../../components/common/UI';

type UserTab = 'Home' | 'Consult' | 'Kundali' | 'History' | 'Profile';
type UserScreen = 'main' | 'birth' | 'calculating' | 'astrologerProfile' | 'connecting' | 'call' | 'chat' | 'callEnded' | 'wallet' | 'remedies';

const ASTROLOGERS = [
  { name: 'Pandit Raghav Acharya', level: 'Expert', lang: 'Hindi, English', rate: 10, rating: '4.9', calls: '1,420', exp: '14 yrs', online: true, about: "Trained in Varanasi's Parashari Jyotish tradition, combines birth-chart precision with practical, calm guidance on career transitions, marriage timing, and Shani Sade Sati remedies.", skills: ['Vedic Astrology', 'Shani & Sade Sati', 'Career Guidance', 'Kundali Matching'] },
  { name: 'Acharya Meera Vedic', level: 'Expert', lang: 'English, Malayalam', rate: 12, rating: '4.8', calls: '980', exp: '11 yrs', online: true, about: 'Specialist in marriage timing and practical remedies with clear communication.', skills: ['Marriage', 'Vedic Astrology', 'Remedies'] },
  { name: 'Jyotishi Vikram', level: 'Senior', lang: 'Hindi, English', rate: 15, rating: '4.7', calls: '640', exp: '8 yrs', online: false, about: 'Focused on finance and health guidance rooted in classical Jyotish.', skills: ['Finance', 'Health', 'Shani'] },
];

export function UserNavigator({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<UserTab>('Home');
  const [screen, setScreen] = useState<UserScreen>('birth');
  const [balance, setBalance] = useState(150);
  const [rechargeAmt, setRechargeAmt] = useState(100);
  const [fullName, setFullName] = useState('Priya Sharma');
  const [dob, setDob] = useState('14/08/1996');
  const [tob, setTob] = useState('06:42 AM');
  const [pob, setPob] = useState('Hyderabad, Telangana, India');
  const [gender, setGender] = useState('Female');
  const [selectedAstro, setSelectedAstro] = useState(0);
  const [rating, setRating] = useState(0);
  const [reviewNote, setReviewNote] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'All' | 'Calls' | 'Chat'>('All');

  const [consultFilter, setConsultFilter] = useState('All');
  const [consultSearch, setConsultSearch] = useState('');
  const [remedyTab, setRemedyTab] = useState<'Free remedies' | 'Pooja quotations'>('Pooja quotations');
  const astro = ASTROLOGERS[selectedAstro];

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
      <ScrollView contentContainerStyle={styles.formContainer}>
        <Text style={styles.pageTitle}>Your Birth Details</Text>
        <Text style={styles.mutedText}>Needed to generate your Kundali & Shani chart</Text>
        <Text style={styles.label}>Full name</Text>
        <TextInput value={fullName} onChangeText={setFullName} placeholder="Enter your full name" style={styles.input} />
        <Text style={styles.label}>Date of birth</Text>
        <TextInput value={dob} onChangeText={setDob} placeholder="DD/MM/YYYY" style={styles.input} />
        <Text style={styles.label}>Time of birth</Text>
        <TextInput value={tob} onChangeText={setTob} placeholder="HH:MM AM / PM" style={styles.input} />
        <Text style={styles.mutedText}>I don't know my exact time</Text>
        <Text style={styles.label}>Place of birth</Text>
        <TextInput value={pob} onChangeText={setPob} placeholder="Search city or town" style={styles.input} />
        <View style={styles.chipRow}>
          {['Mumbai, Maharashtra, India', 'New Delhi, Delhi, India', 'Bengaluru, Karnataka, India'].map((c) => (
            <TouchableOpacity key={c} onPress={() => setPob(c)} style={styles.chip}><Text style={styles.chipText}>{c.split(',')[0]}</Text></TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Gender</Text>
        <View style={styles.chipRow}>
          {['Female', 'Male', 'Other'].map((g) => (
            <TouchableOpacity key={g} onPress={() => setGender(g)} style={[styles.chip, gender === g && styles.chipActive]}>
              <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.mutedText}>Your details are private and encrypted</Text>
        <TouchableOpacity onPress={() => setScreen('calculating')} style={styles.goldBtn}>
          <Text style={styles.goldBtnText}>Generate my Kundali</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  if (screen === 'calculating') {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.pageTitle}>Calculating your planets</Text>
        <Text style={styles.pageTitle}>and Shani position...</Text>
        <Text style={[styles.mutedText, { marginTop: 12, textAlign: 'center' }]}>Generating your Kundali based on birth details</Text>
        <TouchableOpacity onPress={() => { setScreen('main'); setTab('Home'); }} style={[styles.goldBtn, { marginTop: 24, width: 220 }]}>
          <Text style={styles.goldBtnText}>Continue</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (screen === 'astrologerProfile') {
    return (
      <View style={styles.root}>
        <TopBar title="AstroConnect" badge={`Rs ${balance}`} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.pageTitle}>{astro.name}</Text>
          <Text style={styles.mutedText}>{astro.lang}  |  {astro.exp} experience</Text>
          <View style={[styles.badgePill, { alignSelf: 'flex-start', marginTop: 8 }]}><Text style={styles.badgePillText}>{astro.level}</Text></View>
          <View style={styles.statGrid}>
            <Card style={styles.statCard}><Text style={styles.mutedText}>Rating</Text><Text style={styles.statVal}>{astro.rating}</Text></Card>
            <Card style={styles.statCard}><Text style={styles.mutedText}>Calls</Text><Text style={styles.statVal}>{astro.calls}</Text></Card>
            <Card style={styles.statCard}><Text style={styles.mutedText}>Avg call</Text><Text style={styles.statVal}>8 min</Text></Card>
          </View>
          <Card>
            <Text style={styles.cardTitle}>About</Text>
            <Text style={styles.bodyText}>{astro.about}</Text>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Specialisations</Text>
            <View style={styles.chipRow}>{astro.skills.map((s) => <View key={s} style={styles.chip}><Text style={styles.chipText}>{s}</Text></View>)}</View>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Reviews (312 verified)</Text>
            <Text style={styles.bodyText}>Ananya S.  -  18 Dec 2026</Text>
            <Text style={styles.mutedText}>Clear and reassuring reading on my Sade Sati phase. The simple Saturday remedy felt practical and grounded.</Text>
            <Text style={[styles.bodyText, { marginTop: 8 }]}>Rohit K.  -  14 Dec 2026</Text>
            <Text style={styles.mutedText}>Pinpointed my job change timeline accurately without rushing the call. Highly recommend for career questions.</Text>
          </Card>
          <Text style={styles.mutedText}>First 5 min Rs 5 for new users</Text>
          <View style={styles.btnRow}>
            <TouchableOpacity onPress={() => { setScreen('chat'); }} style={[styles.halfBtn, { backgroundColor: COLORS.goldSoft }]}><Text style={styles.btnWhiteText}>Chat  Rs {astro.rate}/min</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => { setScreen('connecting'); }} style={[styles.halfBtn, { backgroundColor: COLORS.gold }]}><Text style={styles.goldBtnText}>Call  Rs {astro.rate}/min</Text></TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'connecting') {
    return (
      <View style={styles.centerContainerDark}>
        <Text style={styles.darkMuted}>Connecting to</Text>
        <Text style={styles.darkTitle}>{astro.name}...</Text>
        <Text style={styles.darkMuted}>Balance Rs {balance}.00 - OK</Text>
        <TouchableOpacity onPress={() => setScreen('call')} style={[styles.goldBtn, { width: 220, marginTop: 24 }]}><Text style={styles.goldBtnText}>Connected (demo)</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => { setScreen('main'); setTab('Consult'); }} style={{ marginTop: 16 }}><Text style={{ color: COLORS.muted, fontWeight: '600' }}>Cancel</Text></TouchableOpacity>
      </View>
    );
  }

  if (screen === 'call') {
    return (
      <View style={styles.callContainer}>
        <View style={styles.lowBalBanner}>
          <Text style={styles.lowBalText}>Low balance - Recharge now to continue without interruption</Text>
          <TouchableOpacity onPress={() => setScreen('wallet')} style={styles.goldSmallBtn}><Text style={styles.goldBtnText}>Recharge now</Text></TouchableOpacity>
        </View>
        <Text style={styles.callName}>{astro.name}</Text>
        <View style={[styles.badgePill, { marginTop: 8, backgroundColor: COLORS.card }]}><Text style={{ color: COLORS.navy, fontWeight: '700', fontSize: 12 }}>{astro.level}</Text></View>
        <Text style={styles.callTimer}>04:00</Text>
        <Text style={styles.callOffer}>Rs 5 offer - ends at 05:00</Text>
        <Text style={styles.darkMuted}>Mute   Speaker   Chat</Text>
        <TouchableOpacity onPress={() => setScreen('callEnded')} style={[styles.redBtn, { width: 220, marginTop: 28 }]}><Text style={styles.btnWhiteText}>End call</Text></TouchableOpacity>
        <Text style={[styles.darkMuted, { marginTop: 16 }]}>warning Low balance (Rs 4.50) - Recharge</Text>
      </View>
    );
  }

  if (screen === 'chat') {
    return (
      <View style={styles.root}>
        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={() => setScreen('main')} style={{ marginRight: 10 }}>
            <Text style={{ color: COLORS.gold, fontWeight: '700', fontSize: 18 }}>←</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.liveTitle}>{astro.name}</Text>
            <Text style={styles.liveSubText}>Online  -  04:12</Text>
          </View>
          <TouchableOpacity onPress={() => setScreen('callEnded')}><Text style={{ color: COLORS.gold, fontWeight: '700' }}>End</Text></TouchableOpacity>
        </View>
        <View style={{ backgroundColor: COLORS.redSoft, borderBottomWidth: 1, borderBottomColor: COLORS.red, paddingHorizontal: 14, paddingVertical: 8 }}>
          <Text style={{ color: COLORS.red, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
            Personal information should not be transferred to astrologer in any moment, strictly avoided
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.msgBubbleUser}><Text style={styles.msgText}>Namaste Acharya ji, I am worried about my career stability during Sade Sati.</Text><Text style={styles.msgTime}>09:14 PM</Text></View>
          <View style={styles.msgBubbleAstro}><Text style={styles.msgTextDark}>Namaste Priya. Your Leo Lagna has a strong tenth house, so this phase tests patience before rewarding steady effort after March.</Text><Text style={styles.msgTimeDark}>09:15 PM</Text></View>
          <Card style={{ backgroundColor: COLORS.goldSoft, borderColor: COLORS.gold }}>
            <Text style={styles.cardTitle}>Remedy</Text>
            <Text style={styles.bodyText}>Saturday Sesame Diya & Shani Mantra</Text>
            <Text style={styles.mutedText}>Simple weekly evening ritual to calm Saturn transit stress.</Text>
          </Card>
          <Card style={{ backgroundColor: COLORS.greenSoft, borderColor: '#86EFAC' }}>
            <Text style={styles.cardTitle}>Pooja Quotation</Text>
            <Text style={styles.bodyText}>Shani Shanti Pooja - Rs 2,100</Text>
            <Text style={styles.mutedText}>Performed in your name with live video sankalp and prasad courier.</Text>
            <Text style={{ color: COLORS.green, fontWeight: '700', marginTop: 6 }}>View on WhatsApp</Text>
          </Card>
        </ScrollView>
        <View style={styles.chatInputRow}>
          <TextInput placeholder="Type your message..." style={styles.chatInput} placeholderTextColor={COLORS.muted} />
          <View style={styles.sendBtn}><Text style={styles.btnWhiteText}>Send</Text></View>
        </View>
      </View>
    );
  }

  if (screen === 'callEnded') {
    return (
      <ScrollView contentContainerStyle={styles.formContainer}>
        <Text style={styles.pageTitle}>{astro.name}</Text>
        <Text style={styles.mutedText}>Call ended - 04:12</Text>
        <Text style={[styles.cardTitle, { marginTop: 20, fontSize: 18 }]}>How was your consultation?</Text>
        <View style={styles.starRow}>
          {[1, 2, 3, 4, 5].map((s) => (
            <TouchableOpacity key={s} onPress={() => setRating(s)}><Text style={[styles.star, rating >= s && styles.starActive]}>*</Text></TouchableOpacity>
          ))}
        </View>
        <View style={styles.chipRow}>
          {['Accurate', 'Clear', 'Helpful', 'Too short'].map((c) => <View key={c} style={styles.chip}><Text style={styles.chipText}>{c}</Text></View>)}
        </View>
        <TextInput value={reviewNote} onChangeText={setReviewNote} placeholder="Share a quick note (optional)" style={[styles.input, { height: 80, textAlignVertical: 'top' }]} multiline />
        <TouchableOpacity onPress={() => { setScreen('main'); setTab('History'); }} style={styles.goldBtn}><Text style={styles.goldBtnText}>Submit</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => { setScreen('main'); setTab('History'); }} style={{ marginTop: 12, alignItems: 'center' }}><Text style={{ color: COLORS.muted, fontWeight: '600' }}>Skip</Text></TouchableOpacity>
        <Card style={{ marginTop: 16, backgroundColor: COLORS.indigoSoft }}>
          <Text style={styles.cardTitle}>AI summary is being prepared</Text>
          <Text style={styles.mutedText}>Key takeaways and remedies will appear in your history shortly.</Text>
        </Card>
      </ScrollView>
    );
  }

  if (screen === 'wallet') {
    const gst = Math.round(rechargeAmt * 0.18);
    const total = rechargeAmt + gst;
    return (
      <View style={styles.root}>
        <TopBar title="Wallet" badge={`Rs ${balance}`} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={{ backgroundColor: COLORS.goldSoft }}>
            <Text style={{ color: COLORS.muted, fontSize: 12 }}>AVAILABLE BALANCE</Text>
            <Text style={{ color: COLORS.gold, fontSize: 32, fontWeight: '700', marginTop: 4 }}>Rs {balance}.00</Text>
          </Card>
          <Text style={styles.cardTitle}>Quick Recharge</Text>
          <View style={styles.chipRow}>
            {[100, 200, 500, 1000].map((amt) => (
              <TouchableOpacity key={amt} onPress={() => setRechargeAmt(amt)} style={[styles.chip, rechargeAmt === amt && styles.chipActive]}>
                <Text style={[styles.chipText, rechargeAmt === amt && styles.chipTextActive]}>Rs {amt}{amt === 200 ? ' Popular' : ''}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>Custom amount</Text>
          <TextInput value={String(rechargeAmt)} onChangeText={(v) => setRechargeAmt(Number(v) || 0)} keyboardType="number-pad" style={styles.input} />
          <Card>
            <Text style={styles.bodyText}>Recharge Rs {rechargeAmt}.00</Text>
            <Text style={styles.bodyText}>GST 18%  Rs {gst}.00</Text>
            <Text style={styles.cardTitle}>You pay  Rs {total}.00</Text>
          </Card>
          <View style={styles.chipRow}>{['UPI', 'Card', 'Netbanking'].map((m) => <View key={m} style={styles.chip}><Text style={styles.chipText}>{m}</Text></View>)}</View>
          <TouchableOpacity onPress={() => { setBalance((b) => b + rechargeAmt); setScreen('main'); }} style={styles.goldBtn}><Text style={styles.goldBtnText}>Pay & recharge</Text></TouchableOpacity>
          <Text style={[styles.cardTitle, { marginTop: 16 }]}>Transactions</Text>
          <Card><Text style={styles.bodyText}>Wallet Recharge (UPI)  20 Dec 2026</Text><Text style={{ color: COLORS.green, fontWeight: '700' }}>+Rs 100.00  Success</Text></Card>
          <Card><Text style={styles.bodyText}>Call with Acharya Ravi  19 Dec 2026</Text><Text style={{ color: COLORS.red, fontWeight: '700' }}>-Rs 80.00  Completed</Text></Card>
          <Card><Text style={styles.bodyText}>Call with Acharya Meera  16 Dec 2026</Text><Text style={{ color: COLORS.red, fontWeight: '700' }}>-Rs 60.00  Completed</Text></Card>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'remedies') {
    return (
      <View style={styles.root}>
        <TopBar title="Remedies & Pooja" badge={`Rs ${balance}`} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.segmentRow}>
            {(['Free remedies', 'Pooja quotations'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setRemedyTab(t)}
                style={[styles.segmentBtn, remedyTab === t && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, remedyTab === t && styles.segmentTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {remedyTab === 'Pooja quotations' ? (
            <Card style={{ marginTop: 12 }}>
              <Text style={styles.mutedText}>Suggested by Acharya Ravi</Text>
              <Text style={styles.cardTitle}>Shani Shanti Pooja</Text>
              <View style={[styles.badgePill, { alignSelf: 'flex-start', marginVertical: 6 }]}><Text style={styles.badgePillText}>Quote Ready</Text></View>
              <Text style={styles.bodyText}>Quotation  Rs 2,100</Text>
              <Text style={styles.bodyText}>Quote ID  Q-1042</Text>
              <Text style={styles.mutedText}>Includes sankalpam in your name, 19,000 Shani mantra japa, til oil abhishekam, and prasad dispatch within 5 days.</Text>
              <View style={styles.btnRow}>
                <TouchableOpacity style={[styles.smallBtn, { backgroundColor: COLORS.gold }]}><Text style={styles.goldBtnText}>Pay & confirm</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.smallBtn, { backgroundColor: COLORS.green }]}><Text style={styles.btnWhiteText}>Open WhatsApp</Text></TouchableOpacity>
              </View>
            </Card>
          ) : (
            <>
              <Card style={{ marginTop: 12 }}>
                <Text style={styles.mutedText}>Mantra · Suggested by Acharya Ravi</Text>
                <Text style={styles.cardTitle}>Hanuman Chalisa & Shani Beej Mantra</Text>
                <Text style={styles.bodyText}>Chant 108 times every Saturday evening facing west.</Text>
              </Card>
              <Card>
                <Text style={styles.mutedText}>Fasting & Ritual · Suggested by Acharya Meera</Text>
                <Text style={styles.cardTitle}>Saturday Sesame Oil Diya</Text>
                <Text style={styles.bodyText}>Light a sesame oil diya at sunset under a Peepal tree.</Text>
              </Card>
              <Card>
                <Text style={styles.mutedText}>Gemstone Guidance</Text>
                <Text style={styles.cardTitle}>Blue Sapphire (Neelam) Consultation</Text>
                <Text style={styles.bodyText}>Wear only after 7-day trial and astrologer confirmation.</Text>
              </Card>
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  const filteredHistory = historyFilter === 'All' ? ['call', 'chat'] : historyFilter === 'Calls' ? ['call'] : ['chat'];

  return (
    <View style={styles.root}>
      <TopBar title="AstroConnect" badge={`Rs ${balance}`} rightText={tab === 'Home' ? 'Wallet' : undefined} onRightPress={tab === 'Home' ? () => setScreen('wallet') : undefined} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {tab === 'Home' && (
          <>
            <Text style={styles.pageTitle}>Namaste, {fullName.split(' ')[0]}</Text>
            <Text style={styles.mutedText}>Sun, 20 Dec  -  Shukla Dashami, Margashirsha</Text>
            <Card style={{ backgroundColor: COLORS.goldSoft, borderColor: COLORS.gold, marginTop: 10 }}>
              <Text style={styles.cardTitle}>NEW USER OFFER</Text>
              <Text style={styles.bodyText}>First 5 min only Rs 5</Text>
              <TouchableOpacity onPress={() => setTab('Consult')} style={[styles.goldSmallBtn, { alignSelf: 'flex-start', marginTop: 8 }]}><Text style={styles.goldBtnText}>Claim now</Text></TouchableOpacity>
            </Card>
            <View style={styles.quickRow}>
              {[['Call', 'Consult'], ['Chat', 'Consult'], ['Kundali', 'Kundali'], ['Remedies', 'Remedies']].map(([label, action]) => (
                <TouchableOpacity key={label} onPress={() => action === 'Consult' ? setTab('Consult') : action === 'Kundali' ? setTab('Kundali') : setScreen('remedies')} style={styles.quickBtn}>
                  <Text style={styles.quickBtnText}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.cardTitle, { marginTop: 8 }]}>Top Astrologers</Text>
            {ASTROLOGERS.slice(0, 2).map((a, idx) => (
              <Card key={a.name}>
                <Text style={styles.cardTitle}>{a.name}</Text>
                <Text style={styles.mutedText}>{a.lang}</Text>
                <Text style={styles.mutedText}>{a.rating}  {a.calls} calls  Rs {a.rate}/min</Text>
                <View style={styles.btnRow}>
                  <TouchableOpacity onPress={() => { setSelectedAstro(idx); setScreen('connecting'); }} style={[styles.smallBtn, { backgroundColor: COLORS.green }]}><Text style={styles.btnWhiteText}>Call</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => { setSelectedAstro(idx); setScreen('chat'); }} style={[styles.smallBtn, { backgroundColor: COLORS.goldSoft }]}><Text style={styles.btnWhiteText}>Chat</Text></TouchableOpacity>
                </View>
              </Card>
            ))}
          </>
        )}

        {tab === 'Consult' && (
          <>
            <Text style={styles.pageTitle}>Consult</Text>
            <TextInput
              value={consultSearch}
              onChangeText={setConsultSearch}
              placeholder="Search astrologer, skill, or language"
              style={styles.input}
              placeholderTextColor={COLORS.muted}
            />
            <View style={styles.chipRow}>
              {['All', 'Online now', 'Career', 'Marriage', 'Health', 'Finance', 'Shani'].map((f) => (
                <TouchableOpacity
                  key={f}
                  onPress={() => setConsultFilter(f)}
                  style={[styles.chip, consultFilter === f && styles.chipActive]}
                >
                  <Text style={[styles.chipText, consultFilter === f && styles.chipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {ASTROLOGERS.filter((a) => {
              const matchesSearch =
                !consultSearch.trim() ||
                a.name.toLowerCase().includes(consultSearch.toLowerCase()) ||
                a.lang.toLowerCase().includes(consultSearch.toLowerCase()) ||
                a.skills.some((s) => s.toLowerCase().includes(consultSearch.toLowerCase()));
              if (!matchesSearch) return false;
              if (consultFilter === 'All') return true;
              if (consultFilter === 'Online now') return a.online;
              return a.skills.some((s) => s.toLowerCase().includes(consultFilter.toLowerCase()));
            }).map((a) => {
              const idx = ASTROLOGERS.indexOf(a);
              return (
                <Card key={a.name}>
                  <TouchableOpacity onPress={() => { setSelectedAstro(idx); setScreen('astrologerProfile'); }}>
                    <Text style={styles.cardTitle}>#{idx + 1} {a.name}  <Text style={{ color: COLORS.gold }}>{a.level}</Text></Text>
                    <Text style={styles.mutedText}>{a.lang}  |  {a.online ? 'Online' : 'Offline'}</Text>
                    <Text style={styles.mutedText}>{a.rating}  {a.calls} calls  {a.exp} exp</Text>
                    <Text style={styles.bodyText}>Rs {a.rate}/min</Text>
                  </TouchableOpacity>
                  <View style={styles.btnRow}>
                    <TouchableOpacity onPress={() => { setSelectedAstro(idx); setScreen('connecting'); }} style={[styles.smallBtn, { backgroundColor: COLORS.green }]}><Text style={styles.btnWhiteText}>Call</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => { setSelectedAstro(idx); setScreen('chat'); }} style={[styles.smallBtn, { backgroundColor: COLORS.goldSoft }]}><Text style={styles.btnWhiteText}>Chat</Text></TouchableOpacity>
                  </View>
                </Card>
              );
            })}
          </>
        )}

        {tab === 'Kundali' && (
          <>
            <Text style={styles.pageTitle}>My Kundali</Text>
            <Card style={{ backgroundColor: COLORS.indigoSoft, borderColor: COLORS.indigo }}>
              <Text style={styles.cardTitle}>Kundali & charts are available during consultation</Text>
              <Text style={styles.bodyText}>For privacy, your Kundali diagram and Shani details are shown only during a live call/chat with an astrologer.</Text>
            </Card>
            <Card>
              <Text style={styles.cardTitle}>Your birth details</Text>
              <Text style={styles.bodyText}>Name: {fullName}</Text>
              <Text style={styles.bodyText}>DOB: {dob}  |  TOB: {tob}</Text>
              <Text style={styles.bodyText}>Place: {pob}</Text>
              <Text style={styles.mutedText}>Lagna: Leo  |  Moon: Cancer  |  Dasha: Saturn-Mercury (shown in detail during call)</Text>
            </Card>
            <TouchableOpacity onPress={() => setTab('Consult')} style={styles.goldBtn}><Text style={styles.goldBtnText}>Consult astrologer to view Kundali</Text></TouchableOpacity>
          </>
        )}

        {tab === 'History' && (
          <>
            <Text style={styles.pageTitle}>My Consultations</Text>
            <View style={styles.chipRow}>
              {(['All', 'Calls', 'Chat'] as const).map((f) => (
                <TouchableOpacity key={f} onPress={() => setHistoryFilter(f)} style={[styles.chip, historyFilter === f && styles.chipActive]}><Text style={[styles.chipText, historyFilter === f && styles.chipTextActive]}>{f}</Text></TouchableOpacity>
              ))}
            </View>
            {filteredHistory.includes('call') && (
              <Card>
                <Text style={styles.cardTitle}>Acharya Ravi  -  call  20 Dec - 12 min</Text>
                <View style={[styles.badgePill, { alignSelf: 'flex-start', marginVertical: 6, backgroundColor: COLORS.greenSoft }]}><Text style={[styles.badgePillText, { color: COLORS.green }]}>Solved</Text></View>
                <Text style={styles.mutedText}>Career</Text>
                <Text style={styles.bodyText}>AI SUMMARY: Saturn's transit in your 10th house indicates steady career growth after February. Avoid job switches during peak Sade Sati and focus on skill consolidation.</Text>
                <Text style={styles.bodyText}>Remedy given: Chant Shani Beej Mantra 108 times every Saturday</Text>
                <Text style={styles.bodyText}>Quotation received: Shani Shanti Pooja Rs 2,100</Text>
                <View style={styles.btnRow}>
                  <TouchableOpacity onPress={() => setScreen('remedies')} style={[styles.smallBtn, { backgroundColor: COLORS.goldSoft }]}><Text style={styles.btnWhiteText}>View on WhatsApp</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setTab('Consult')} style={[styles.smallBtn, { backgroundColor: COLORS.gold }]}><Text style={styles.goldBtnText}>Consult again</Text></TouchableOpacity>
                </View>
              </Card>
            )}
            {filteredHistory.includes('chat') && (
              <Card>
                <Text style={styles.cardTitle}>Acharya Meera  -  chat  15 Dec - 18 min</Text>
                <View style={[styles.badgePill, { alignSelf: 'flex-start', marginVertical: 6 }]}><Text style={styles.badgePillText}>Open</Text></View>
                <Text style={styles.mutedText}>Marriage</Text>
                <Text style={styles.bodyText}>AI SUMMARY: Venus mahadasha brings auspicious alignment in your 7th house from March onward. Share partner birth details in follow-up for full Ashtakoot matching.</Text>
                <Text style={styles.bodyText}>Remedy given: Offer white flowers on Friday morning</Text>
                <Text style={styles.bodyText}>Quotation received: Navagraha Havan Rs 1,500</Text>
                <View style={styles.btnRow}>
                  <TouchableOpacity onPress={() => setScreen('remedies')} style={[styles.smallBtn, { backgroundColor: COLORS.goldSoft }]}><Text style={styles.btnWhiteText}>View on WhatsApp</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setTab('Consult')} style={[styles.smallBtn, { backgroundColor: COLORS.gold }]}><Text style={styles.goldBtnText}>Consult again</Text></TouchableOpacity>
                </View>
              </Card>
            )}
          </>
        )}

        {tab === 'Profile' && (
          <>
            <Text style={styles.pageTitle}>Profile</Text>
            <Card>
              <Text style={styles.cardTitle}>{fullName}</Text>
              <Text style={styles.mutedText}>+91 98765 43210</Text>
              <Text style={styles.bodyText}>Birth details: Leo - Cancer</Text>
              <Text style={styles.bodyText}>{dob}  {tob}  {pob}</Text>
              <TouchableOpacity onPress={() => setScreen('birth')} style={{ marginTop: 8 }}><Text style={styles.linkText}>Edit Birth Details</Text></TouchableOpacity>
            </Card>
            <Card>
              <TouchableOpacity onPress={() => setScreen('wallet')}><Text style={styles.menuItem}>Wallet  Rs {balance}</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setScreen('wallet')}><Text style={styles.menuItem}>Transactions</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setTab('History')}><Text style={styles.menuItem}>Consultation History</Text></TouchableOpacity>
              <Text style={styles.menuItem}>Language  English</Text>
              <Text style={styles.menuItem}>Help & Support</Text>
              <Text style={styles.menuItem}>Terms & Privacy</Text>
            </Card>
            <TouchableOpacity onPress={onLogout} style={styles.redBtn}><Text style={styles.btnWhiteText}>Logout</Text></TouchableOpacity>
          </>
        )}
      </ScrollView>
      <BottomNav tabs={['Home', 'Consult', 'Kundali', 'History', 'Profile']} active={tab} onSelect={(t) => { setTab(t); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 16, paddingBottom: 24 },
  formContainer: { flexGrow: 1, backgroundColor: COLORS.bg, padding: 24, paddingTop: 48 },
  centerContainer: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', padding: 24 },
  centerContainerDark: { flex: 1, backgroundColor: COLORS.goldSoft, justifyContent: 'center', alignItems: 'center', padding: 24 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  bodyText: { fontSize: 13, color: COLORS.text, marginTop: 4, lineHeight: 19 },
  mutedText: { fontSize: 12, color: COLORS.muted, marginTop: 2, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.text, marginTop: 10, marginBottom: 4 },
  input: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, color: COLORS.text, marginBottom: 6 },
  goldBtn: { backgroundColor: COLORS.gold, padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  goldBtnText: { color: COLORS.navy, fontWeight: '700', fontSize: 14 },
  goldSmallBtn: { backgroundColor: COLORS.gold, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  redBtn: { backgroundColor: COLORS.red, padding: 14, borderRadius: 8, alignItems: 'center' },
  btnWhiteText: { color: COLORS.text, fontWeight: '700', fontSize: 13 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  smallBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  halfBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.goldSoft, borderColor: COLORS.gold },
  chipText: { fontSize: 12, color: COLORS.text, fontWeight: '600' },
  chipTextActive: { color: COLORS.text },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  statCard: { width: '31%', marginBottom: 0 },
  statVal: { fontSize: 17, fontWeight: '700', color: COLORS.navy, marginTop: 4 },
  quickRow: { flexDirection: 'row', gap: 8, marginVertical: 10 },
  quickBtn: { flex: 1, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  quickBtnText: { color: COLORS.navy, fontWeight: '700', fontSize: 12 },
  segmentRow: { flexDirection: 'row', backgroundColor: COLORS.card, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: COLORS.goldSoft },
  segmentText: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
  segmentTextActive: { color: COLORS.text },
  kundaliBox: { backgroundColor: COLORS.bg, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, marginTop: 8 },
  kundaliText: { fontSize: 13, color: COLORS.navy, fontWeight: '600', marginVertical: 2 },
  callContainer: { flex: 1, backgroundColor: COLORS.goldSoft, justifyContent: 'center', alignItems: 'center', padding: 24 },
  lowBalBanner: { position: 'absolute', top: 50, left: 16, right: 16, backgroundColor: COLORS.goldSoft, padding: 12, borderRadius: 8, flexDirection: 'row', alignItems: 'center' },
  lowBalText: { color: COLORS.navy, fontWeight: '700', fontSize: 12, flex: 1, marginRight: 8 },
  callName: { color: COLORS.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  callTimer: { color: COLORS.gold, fontSize: 40, fontWeight: '700', marginVertical: 12 },
  callOffer: { color: COLORS.muted, fontSize: 13, marginBottom: 18 },
  darkTitle: { color: COLORS.text, fontSize: 24, fontWeight: '700', marginTop: 6, textAlign: 'center' },
  darkMuted: { color: COLORS.muted, fontSize: 13, marginTop: 8, textAlign: 'center' },
  badgePill: { backgroundColor: COLORS.indigoSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgePillText: { color: COLORS.indigo, fontSize: 11, fontWeight: '700' },
  linkText: { color: COLORS.indigo, fontWeight: '700', fontSize: 13, marginTop: 8 },
  menuItem: { fontSize: 14, color: COLORS.text, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  chatHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 44, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: COLORS.goldSoft },
  liveTitle: { color: COLORS.text, fontWeight: '700', fontSize: 15 },
  liveSubText: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  msgBubbleUser: { alignSelf: 'flex-end', backgroundColor: COLORS.goldSoft, padding: 10, borderRadius: 10, marginBottom: 10, maxWidth: '85%' },
  msgBubbleAstro: { alignSelf: 'flex-start', backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, padding: 10, borderRadius: 10, marginBottom: 10, maxWidth: '85%' },
  msgText: { color: COLORS.text, fontSize: 13 },
  msgTime: { color: COLORS.muted, fontSize: 10, marginTop: 4, textAlign: 'right' },
  msgTextDark: { color: COLORS.text, fontSize: 13 },
  msgTimeDark: { color: COLORS.muted, fontSize: 10, marginTop: 4 },
  chatInputRow: { flexDirection: 'row', padding: 10, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.card, gap: 8 },
  chatInput: { flex: 1, backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: COLORS.text },
  sendBtn: { backgroundColor: COLORS.gold, paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center' },
  starRow: { flexDirection: 'row', marginVertical: 10 },
  star: { fontSize: 34, color: '#D1D5DB', marginRight: 4 },
  starActive: { color: COLORS.gold },
});
