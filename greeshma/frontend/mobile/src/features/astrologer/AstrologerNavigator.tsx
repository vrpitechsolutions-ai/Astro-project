import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Pressable, StyleSheet, ScrollView, BackHandler } from 'react-native';
import { COLORS } from '../../theme/colors';
import { TopBar, Card, BottomNav } from '../../components/common/UI';

type AstroTab = 'Home' | 'Calls' | 'Earnings' | 'Profile';
type ConsoleTab = 'Kundali' | 'AI Summary' | 'Notes' | 'Remedy';
type SubScreen = 'main' | 'incoming' | 'console' | 'ended' | 'notifications' | 'payouts' | 'remedies' | 'availability' | 'performance' | 'support';

export function AstrologerNavigator({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<AstroTab>('Home');
  const [screen, setScreen] = useState<SubScreen>('main');
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('Kundali');
  const [isOnline, setIsOnline] = useState(true);
  const [audioOn, setAudioOn] = useState(true);
  const [chatOn, setChatOn] = useState(true);
  const [videoOn, setVideoOn] = useState(false);
  const [note, setNote] = useState('');
  const [waiting, setWaiting] = useState([{ id: 1, name: 'Priya Sharma', topic: 'Career', type: 'Audio', wait: '0:23' }]);
  const [callFilter, setCallFilter] = useState<'All' | 'Audio' | 'Chat' | 'Video'>('All');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profile, setProfile] = useState({
    name: 'Acharya Ravi',
    level: 'Expert',
    id: 'AST-0042',
    specialities: 'Vedic Astrology, Prashna, Career & Marriage',
    languages: 'Hindi, English, Sanskrit',
    experience: '12 years',
    bio: 'Jyotish Acharya specialising in planetary transits, Saturn dasha remedies, and practical career guidance.',
    bank: 'HDFC ****4417 / UPI',
  });
  const [remediesTab, setRemediesTab] = useState<'Quotations' | 'Free remedies'>('Quotations');
  const [newQuotation, setNewQuotation] = useState(false);
  const [quotation, setQuotation] = useState({ name: '', amount: '', note: '' });
  const [quotations, setQuotations] = useState([
    { id: 'Q-1042', client: 'Priya S.', name: 'Shani Shanti', amount: 'Rs 12,100', status: 'Sent on WhatsApp' },
    { id: 'Q-1041', client: 'Anita V.', name: 'Navagraha', amount: 'Rs 15,100', status: 'Paid' },
    { id: 'Q-1040', client: 'Ramesh K.', name: 'Rudrabhishek', amount: 'Rs 13,100', status: 'Pending' },
  ]);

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
    return (
      <View style={styles.incomingContainer}>
        <Text style={styles.incomingHeader}>Incoming audio call</Text>
        <View style={styles.avatarRing}><Text style={styles.avatarInitials}>PS</Text></View>
        <Text style={styles.incomingName}>Priya Sharma</Text>
        <Text style={styles.incomingMeta}>New user  -  Topic: Career  -  First consultation</Text>
        <Text style={styles.incomingTimer}>Accept within  0:23</Text>
        <Text style={styles.incomingHint}>Kundali and past summary will open once you accept.</Text>
        <View style={styles.incomingActions}>
          <TouchableOpacity onPress={() => setScreen('console')} style={[styles.circleBtn, { backgroundColor: COLORS.green }]}><Text style={styles.circleBtnText}>Accept</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setScreen('main')} style={[styles.circleBtn, { backgroundColor: COLORS.red }]}><Text style={styles.circleBtnText}>Decline</Text></TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => { setIsOnline(false); setScreen('main'); }} style={{ marginTop: 24 }}><Text style={{ color: COLORS.muted }}>Set me offline</Text></TouchableOpacity>
      </View>
    );
  }

  if (screen === 'console') {
    return (
      <View style={styles.root}>
        <View style={styles.liveHeader}>
          <Text style={styles.liveTitle}>LIVE  Priya Sharma - Consultation: Career</Text>
          <Text style={styles.liveTime}>04:33</Text>
        </View>
        <View style={styles.liveSubBar}>
          <Text style={styles.liveSubText}>Audio consultation - Rs 15/min</Text>
          <Text style={styles.liveSubText}>User balance Rs 158</Text>
        </View>
        <View style={styles.segmentRow}>
          {(['Kundali', 'AI Summary', 'Notes', 'Remedy'] as ConsoleTab[]).map((t) => (
            <TouchableOpacity key={t} onPress={() => setConsoleTab(t)} style={[styles.segmentBtn, consoleTab === t && styles.segmentBtnActive]}>
              <Text style={[styles.segmentText, consoleTab === t && styles.segmentTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          {consoleTab === 'Kundali' && (
            <Card>
              <Text style={styles.cardTitle}>Lagna Kundali (Saturn highlighted)</Text>
              <Text style={styles.mutedText}>Born: 14 Aug 1996, 06:42 AM, Hyderabad</Text>
              <View style={styles.kundaliBox}>
                <Text style={styles.kundaliText}>1 Asc - Su | 2 Me | 3 Ve | 4 Mo</Text>
                <Text style={styles.kundaliText}>5 Ma | 6 Ra | 7 Ju | 10 Sa (R) | 12 Ke</Text>
              </View>
              <Text style={[styles.cardTitle, { marginTop: 12 }]}>Shani Details</Text>
              <Text style={styles.bodyText}>Placement: 10th house  |  Sade Sati: 2nd phase  |  Dasha: Saturn-Mercury</Text>
              <Text style={styles.mutedText}>Kundali and history auto-hide the moment the call ends.</Text>
            </Card>
          )}
          {consoleTab === 'AI Summary' && (
            <Card>
              <View style={styles.viewOnlyBadge}><Text style={styles.viewOnlyText}>VIEW ONLY - visible during call</Text></View>
              <Text style={styles.cardTitle}>Past Consultation History</Text>
              <Text style={styles.bodyText}>Status: partly solved</Text>
              <Text style={styles.bodyText}>Previous session: Nov 12 - Acharya Ravi: Job change delayed by Saturn period</Text>
              <Text style={styles.bodyText}>Prescribed practice: Remedy - Hanuman chalisa on Saturdays</Text>
              <Text style={styles.bodyText}>Pending booking: Pooja Shani Shanti quoted Rs 12,100; not yet booked</Text>
              <Text style={styles.mutedText}>No copy or export</Text>
            </Card>
          )}
          {consoleTab === 'Notes' && (
            <Card>
              <Text style={styles.cardTitle}>Prescribe Remedy</Text>
              <View style={styles.chipRow}>{['Mantra','Fasting','Gemstone','Donation'].map(c => <View key={c} style={styles.chip}><Text style={styles.chipText}>{c}</Text></View>)}</View>
              <TextInput value={note} onChangeText={setNote} placeholder="Type remedy / note..." multiline style={styles.textArea} placeholderTextColor={COLORS.muted} />
            </Card>
          )}
          {consoleTab === 'Remedy' && (
            <Card>
              <Text style={styles.cardTitle}>Send Pooja Quotation (Q-1043)</Text>
              <Text style={styles.label}>Pooja name</Text>
              <TextInput defaultValue="Shani Shanti" style={styles.input} />
              <Text style={styles.label}>Amount</Text>
              <TextInput defaultValue="2,100" style={styles.input} keyboardType="number-pad" />
              <Text style={styles.label}>Notes (optional)</Text>
              <TextInput placeholder="e.g. Perform on Saturday evening with sankalp" style={styles.input} placeholderTextColor={COLORS.muted} />
              <View style={{ backgroundColor: COLORS.greenSoft, padding: 10, borderRadius: 8, marginTop: 8 }}>
                <Text style={styles.mutedText}>WhatsApp preview</Text>
                <Text style={styles.bodyText}>Pooja: Shani Shanti | Amount: Rs 12,100 | Quote ID Q-1043 | From: Acharya Ravi</Text>
              </View>
              <TouchableOpacity style={[styles.goldBtn, { marginTop: 12 }]}><Text style={styles.goldBtnText}>Send on WhatsApp</Text></TouchableOpacity>
            </Card>
          )}
        </ScrollView>
        <View style={styles.consoleFooter}>
          <Text style={styles.mutedText}>Mute  Hold  Chat  |  Screenshots disabled</Text>
          <TouchableOpacity onPress={() => setScreen('ended')} style={[styles.redBtn, { marginTop: 8 }]}><Text style={styles.btnWhiteText}>End call</Text></TouchableOpacity>
        </View>
      </View>
    );
  }

  if (screen === 'ended') {
    return (
      <View style={styles.endedContainer}>
        <Text style={styles.pageTitle}>Call ended - 9m 05s</Text>
        <Text style={styles.mutedText}>Priya Sharma  -  Consultation: Career</Text>
        <Card style={{ marginTop: 16 }}>
          <Text style={styles.mutedText}>Session payout  -  Expert</Text>
          <Text style={styles.bigAmount}>Earned  Rs 145.00</Text>
          <Text style={styles.bodyText}>Level payout: Expert Rs 16/min</Text>
          <Text style={styles.bodyText}>First-call guarantee bonus</Text>
          <Text style={styles.mutedText}>Kundali and history are now hidden. AI summary of this call saved for the next astrologer.</Text>
          <Text style={styles.mutedText}>Rating will appear after user submits</Text>
        </Card>
        <TouchableOpacity onPress={() => setScreen('main')} style={styles.goldBtn}><Text style={styles.goldBtnText}>Back to dashboard</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => { setIsOnline(true); setScreen('main'); }} style={[styles.outlineBtn, { marginTop: 10 }]}><Text style={styles.outlineBtnText}>Go online for next call</Text></TouchableOpacity>
      </View>
    );
  }

  if (screen === 'notifications') {
    return (
      <View style={styles.root}>
        <TopBar title="Notifications" badge="ASTROLOGER" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.mutedText}>2 unread  |  Mark all read</Text>
          <Text style={[styles.cardTitle, { marginTop: 10 }]}>TODAY</Text>
          <Card><Text style={styles.cardTitle}>Rating 5.0 from Priya S.</Text><Text style={styles.mutedText}>Career consultation - 9m 05s  |  12m ago</Text></Card>
          <Card><Text style={styles.cardTitle}>Payout of Rs 118,240 processed</Text><Text style={styles.mutedText}>Settled to HDFC ****4417 / UPI  |  2h ago</Text></Card>
          <Text style={[styles.cardTitle, { marginTop: 6 }]}>EARLIER</Text>
          <Card><Text style={styles.cardTitle}>You are 40 calls from Expert level</Text><Text style={styles.mutedText}>Keep your rating above 4.6 to unlock Rs 16/min  |  Yesterday</Text></Card>
          <Card><Text style={styles.cardTitle}>Low call duration alert</Text><Text style={styles.mutedText}>Avg call duration is 7m 50s (target 8m)  |  18 Dec</Text></Card>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'support') {
    return (
      <View style={styles.root}>
        <TopBar title="Help & Support" badge="ASTROLOGER" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={{ backgroundColor: COLORS.goldSoft, borderColor: COLORS.gold }}>
            <Text style={styles.cardTitle}>Contact our team</Text>
            <Text style={styles.bodyText}>Astrologer help desk & FAQs</Text>
            <Text style={styles.bodyText}>Email: support@astroconnect.example</Text>
            <Text style={styles.bodyText}>Phone: +91 1800 123 4567</Text>
            <Text style={styles.mutedText}>We usually respond within 24 hours.</Text>
          </Card>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'payouts') {
    return (
      <View style={styles.root}>
        <TopBar title="Payouts" badge="ASTROLOGER" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={{ backgroundColor: COLORS.goldSoft }}>
            <Text style={{ color: COLORS.muted, fontSize: 12 }}>Next payout  Rs 118,240  -  Fri 26 Dec</Text>
            <Text style={{ color: COLORS.gold, fontSize: 30, fontWeight: '700', marginTop: 6 }}>Rs 118,240</Text>
            <Text style={{ color: COLORS.muted, marginTop: 4 }}>HDFC ****4417 / UPI</Text>
          </Card>
          <Text style={styles.cardTitle}>Payout history</Text>
          {[['19 Dec','Rs 14,620','Processing'],['12 Dec','Rs 15,180','Paid'],['05 Dec','Rs 14,340','Paid'],['28 Nov','Rs 14,100','Paid']].map(([d,a,s]) => (
            <Card key={d}><Text style={styles.bodyText}>{d}  -  HDFC ****4417</Text><Text style={{ color: s==='Paid'?COLORS.green:COLORS.gold, fontWeight:'700' }}>{a} {s}</Text></Card>
          ))}
          <TouchableOpacity style={styles.goldBtn}><Text style={styles.goldBtnText}>Download statement PDF</Text></TouchableOpacity>
          <Text style={styles.mutedText}>Level slab applied automatically; GST is not deducted from you.</Text>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'remedies') {
    return (
      <View style={styles.root}>
        <TopBar title="Remedies" badge="ASTROLOGER" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.segmentRow}>
            <TouchableOpacity onPress={() => setRemediesTab('Quotations')} style={[styles.segmentBtn, remediesTab === 'Quotations' && styles.segmentBtnActive]}>
              <Text style={[styles.segmentText, remediesTab === 'Quotations' && styles.segmentTextActive]}>Quotations</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setRemediesTab('Free remedies')} style={[styles.segmentBtn, remediesTab === 'Free remedies' && styles.segmentBtnActive]}>
              <Text style={[styles.segmentText, remediesTab === 'Free remedies' && styles.segmentTextActive]}>Free remedies</Text>
            </TouchableOpacity>
          </View>

          {remediesTab === 'Quotations' && (
            <>
              {quotations.map((q) => (
                <Card key={q.id}>
                  <Text style={styles.cardTitle}>{q.id} - {q.client}</Text>
                  <Text style={styles.bodyText}>{q.name}  -  {q.amount}</Text>
                  <Text style={{ color: q.status === 'Paid' ? COLORS.green : q.status === 'Pending' ? COLORS.gold : COLORS.indigo, fontWeight: '700', marginTop: 4 }}>{q.status}</Text>
                </Card>
              ))}
              <TouchableOpacity onPress={() => setNewQuotation(true)} style={styles.goldBtn}>
                <Text style={styles.goldBtnText}>New quotation</Text>
              </TouchableOpacity>
              {newQuotation && (
                <Card style={{ marginTop: 10 }}>
                  <Text style={styles.cardTitle}>Create quotation</Text>
                  <Text style={styles.label}>Pooja name</Text>
                  <TextInput value={quotation.name} onChangeText={(v) => setQuotation({ ...quotation, name: v })} placeholder="Shani Shanti" style={styles.input} placeholderTextColor={COLORS.muted} />
                  <Text style={styles.label}>Amount</Text>
                  <TextInput value={quotation.amount} onChangeText={(v) => setQuotation({ ...quotation, amount: v })} placeholder="Rs 2,100" keyboardType="number-pad" style={styles.input} placeholderTextColor={COLORS.muted} />
                  <Text style={styles.label}>Notes (optional)</Text>
                  <TextInput value={quotation.note} onChangeText={(v) => setQuotation({ ...quotation, note: v })} placeholder="Perform on Saturday evening" style={styles.input} placeholderTextColor={COLORS.muted} />
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      onPress={() => {
                        const id = `Q-${1043 + quotations.length}`;
                        setQuotations([{ id, client: 'New client', name: quotation.name || 'Pooja', amount: quotation.amount ? `Rs ${quotation.amount}` : 'Rs 0', status: 'Pending' }, ...quotations]);
                        setQuotation({ name: '', amount: '', note: '' });
                        setNewQuotation(false);
                      }}
                      style={[styles.smallBtn, { backgroundColor: COLORS.gold }]}
                    >
                      <Text style={styles.goldBtnText}>Send on WhatsApp</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setNewQuotation(false)} style={[styles.smallBtn, { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border }]}>
                      <Text style={styles.textBtnText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              )}
            </>
          )}

          {remediesTab === 'Free remedies' && (
            <>
              {[
                ['Saturday sesame diya', 'Light a sesame oil diya at dusk and chant Om Sham Shanicharaya Namah.'],
                ['Shanti path', 'Recite Shanti path after evening prayers for calm Saturn transit.'],
                ['Charity', 'Donate mustard oil or grains on Saturday with a clear sankalp.'],
              ].map(([title, text]) => (
                <Card key={title}>
                  <Text style={styles.cardTitle}>{title}</Text>
                  <Text style={styles.bodyText}>{text}</Text>
                </Card>
              ))}
              <TouchableOpacity style={styles.goldBtn}>
                <Text style={styles.goldBtnText}>Share free remedy</Text>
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
        <TopBar title="Availability" badge="ASTROLOGER" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card>
            <Text style={styles.cardTitle}>Online modes</Text>
            <View style={styles.modeRow}>
              <TouchableOpacity onPress={() => setAudioOn(v => !v)} style={[styles.modeBtn, audioOn ? styles.modeBtnOn : styles.modeBtnOff]}>
                <Text style={styles.modeEmoji}>📞</Text>
                <Text style={[styles.modeLabel, audioOn ? styles.modeLabelOn : styles.modeLabelOff]}>Audio</Text>
                <Text style={styles.modeState}>{audioOn ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setChatOn(v => !v)} style={[styles.modeBtn, chatOn ? styles.modeBtnOn : styles.modeBtnOff]}>
                <Text style={styles.modeEmoji}>💬</Text>
                <Text style={[styles.modeLabel, chatOn ? styles.modeLabelOn : styles.modeLabelOff]}>Chat</Text>
                <Text style={styles.modeState}>{chatOn ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setVideoOn(v => !v)} style={[styles.modeBtn, videoOn ? styles.modeBtnOn : styles.modeBtnOff]}>
                <Text style={styles.modeEmoji}>🎥</Text>
                <Text style={[styles.modeLabel, videoOn ? styles.modeLabelOn : styles.modeLabelOff]}>Video</Text>
                <Text style={styles.modeState}>{videoOn ? 'ON' : 'OFF'}</Text>
                <Text style={styles.modeHint}>special users</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.outlineBtn,{marginTop:8}]}><Text style={styles.outlineBtnText}>Take a 30-min break</Text></TouchableOpacity>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Weekly schedule</Text>
            {['Mon 09:00 - 18:00','Tue 09:00 - 18:00','Wed 09:00 - 18:00','Thu 09:00 - 18:00','Fri 09:00 - 18:00','Sat 10:00 - 16:00','Sun 10:00 - 14:00'].map(d => <Text key={d} style={styles.bodyText}>{d}</Text>)}
            <Text style={styles.mutedText}>Staying online and responding quickly improves your priority.</Text>
          </Card>
          <TouchableOpacity style={styles.goldBtn}><Text style={styles.goldBtnText}>Save availability</Text></TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  if (screen === 'performance') {
    return (
      <View style={styles.root}>
        <TopBar title="Performance" badge="ASTROLOGER" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.pageTitle}>Performance</Text>
          <View style={styles.statGrid}>
            <Card style={[styles.statCard, styles.statCardPictorial]}><Text style={styles.statIcon}>📞</Text><Text style={styles.mutedText}>Calls attended</Text><Text style={styles.statVal}>1,420</Text><Text style={styles.bodyText}>860 / 500 target</Text></Card>
            <Card style={[styles.statCard, styles.statCardPictorial]}><Text style={styles.statIcon}>⏱️</Text><Text style={styles.mutedText}>Avg call duration</Text><Text style={styles.statVal}>8m 12s</Text><Text style={styles.bodyText}>7m 50s / 8m target</Text></Card>
            <Card style={[styles.statCard, styles.statCardPictorial]}><Text style={styles.statIcon}>⭐</Text><Text style={styles.mutedText}>Rating</Text><Text style={styles.statVal}>4.9/5</Text><Text style={styles.bodyText}>4.7 / 4.6 target</Text></Card>
            <Card style={[styles.statCard, styles.statCardPictorial]}><Text style={styles.statIcon}>₹</Text><Text style={styles.mutedText}>Today's earnings</Text><Text style={styles.statVal}>Rs 1640</Text><Text style={styles.bodyText}>Expert Rs 16/min</Text></Card>
          </View>
          <Card>
            <Text style={styles.cardTitle}>Calls this week  118 total</Text>
            <View style={styles.weekRow}>
              {[['Mon',14],['Tue',18],['Wed',15],['Thu',22],['Fri',19],['Sat',17],['Sun',13]].map(([d,v]) => (
                <View key={d} style={styles.weekItem}>
                  <View style={[styles.weekBar, { height: 12 + Number(v) * 2 }]} />
                  <Text style={styles.weekDay}>{d}</Text>
                  <Text style={styles.weekVal}>{v}</Text>
                </View>
              ))}
            </View>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Ratings</Text>
            <Text style={styles.bodyText}>4.9 average</Text>
            <View style={styles.ratingRow}>
              {([['5',88],['4',9],['3',2],['2',1],['1',0]] as [string, number][]).map(([star,pct]) => (
                <View key={star} style={styles.ratingItem}>
                  <Text style={styles.ratingStar}>{star}★</Text>
                  <View style={styles.ratingTrack}><View style={[styles.ratingFill, { width: `${pct}%` }]} /></View>
                  <Text style={styles.ratingPct}>{pct}%</Text>
                </View>
              ))}
            </View>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Senior -&gt; Expert (2 of 3 met)</Text>
            <Text style={styles.bodyText}>Calls 860 / 500 target  ✓</Text>
            <Text style={styles.bodyText}>Rating 4.7 / 4.6  ✓</Text>
            <Text style={styles.bodyText}>Avg duration 7m 50s / 8m  •</Text>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Top 3% this week  (Priority score)</Text>
            <View style={styles.scoreRow}>
              {[['Rating',40],['Avg call',20],['Calls',20],['Repeat/resolution',20]].map(([label,pct]) => (
                <View key={label} style={styles.scoreItem}>
                  <View style={styles.scoreCircle}><Text style={styles.scorePct}>{pct}%</Text></View>
                  <Text style={styles.scoreLabel}>{label}</Text>
                </View>
              ))}
            </View>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Recent reviews</Text>
            {[['PS','5.0','2h ago','Calm, accurate career guidance and clear timing.'],['RK','4.5','Yesterday','Practical Saturday remedies without any pressure.'],['AV','5.0','2d ago','Explained my Saturn dasha patiently and clearly.']].map(([ini,rating,time,text]) => (
              <View key={ini} style={styles.reviewItem}>
                <View style={styles.reviewAvatar}><Text style={styles.reviewInitials}>{ini}</Text></View>
                <View style={{ flex: 1 }}><Text style={styles.bodyText}>{ini}  {rating}  {time}</Text><Text style={styles.mutedText}>{text}</Text></View>
              </View>
            ))}
          </Card>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TopBar title="AstroConnect" badge="ASTROLOGER" rightText={tab === 'Home' ? 'Simulate Call' : undefined} onRightPress={() => setScreen('incoming')} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {tab === 'Home' && (
          <>
            <Text style={styles.pageTitle}>Namaste, Acharya Ravi</Text>
            <View style={styles.btnRow}>
              <Pressable onPress={() => setScreen('notifications')} style={({ pressed }) => [styles.textBtn, pressed && styles.textBtnPressed]}><Text style={styles.textBtnText}>Notifications</Text></Pressable>
              <Pressable onPress={() => setScreen('performance')} style={({ pressed }) => [styles.textBtn, pressed && styles.textBtnPressed]}><Text style={styles.textBtnText}>Performance</Text></Pressable>
            </View>
            <Card style={{ marginTop: 10 }}>
              <View style={styles.toggleRow}>
                <Text style={styles.cardTitle}>You are {isOnline ? 'Online' : 'Offline'}</Text>
                <TouchableOpacity onPress={() => setIsOnline(v => !v)} style={[styles.statusPill, { backgroundColor: isOnline ? COLORS.greenSoft : COLORS.redSoft }]}>
                  <Text style={{ color: isOnline ? COLORS.green : COLORS.red, fontWeight: '700', fontSize: 12 }}>{isOnline ? 'ONLINE' : 'OFFLINE'}</Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.mutedText, { marginBottom: 8 }]}>Customers choose per mode</Text>
              <View style={styles.modeRow}>
                <TouchableOpacity onPress={() => setAudioOn(v => !v)} style={[styles.modeBtn, audioOn ? styles.modeBtnOn : styles.modeBtnOff]}>
                  <Text style={styles.modeEmoji}>📞</Text>
                  <Text style={[styles.modeLabel, audioOn ? styles.modeLabelOn : styles.modeLabelOff]}>Audio</Text>
                  <Text style={styles.modeState}>{audioOn ? 'ON' : 'OFF'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setChatOn(v => !v)} style={[styles.modeBtn, chatOn ? styles.modeBtnOn : styles.modeBtnOff]}>
                  <Text style={styles.modeEmoji}>💬</Text>
                  <Text style={[styles.modeLabel, chatOn ? styles.modeLabelOn : styles.modeLabelOff]}>Chat</Text>
                  <Text style={styles.modeState}>{chatOn ? 'ON' : 'OFF'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setVideoOn(v => !v)} style={[styles.modeBtn, videoOn ? styles.modeBtnOn : styles.modeBtnOff]}>
                  <Text style={styles.modeEmoji}>🎥</Text>
                  <Text style={[styles.modeLabel, videoOn ? styles.modeLabelOn : styles.modeLabelOff]}>Video</Text>
                  <Text style={styles.modeState}>{videoOn ? 'ON' : 'OFF'}</Text>
                  <Text style={styles.modeHint}>special users</Text>
                </TouchableOpacity>
              </View>
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Waiting list</Text>
              <Text style={styles.mutedText}>Users trying to connect will appear here</Text>
              {waiting.length === 0 ? (
                <Text style={[styles.bodyText, { marginTop: 10 }]}>No users waiting right now.</Text>
              ) : waiting.map((w) => (
                <View key={w.id} style={styles.waitItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bodyText}>{w.name}  -  {w.topic}</Text>
                    <Text style={styles.mutedText}>{w.type} request  •  waiting {w.wait}</Text>
                  </View>
                  <View style={{ gap: 6 }}>
                    <TouchableOpacity onPress={() => { setWaiting([]); setScreen('console'); }} style={[styles.smallBtn, { backgroundColor: COLORS.green }]}><Text style={styles.btnWhiteText}>Accept</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => setWaiting(waiting.filter(x => x.id !== w.id))} style={[styles.smallBtn, { backgroundColor: COLORS.red }]}><Text style={styles.btnWhiteText}>Reject</Text></TouchableOpacity>
                  </View>
                </View>
              ))}
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Level: Expert  |  Priority: Top 3% this week</Text>
              <Text style={styles.mutedText}>Keep rating above 4.7 and avg call near 8 min to hold priority slots.</Text>
            </Card>
          </>
        )}

        {tab === 'Calls' && (
          <>
            <Text style={styles.pageTitle}>Calls</Text>
            <View style={styles.chipRow}>
              {(['All','Audio','Chat','Video'] as const).map((c) => (
                <TouchableOpacity key={c} onPress={() => setCallFilter(c)} style={[styles.chip, callFilter === c && styles.chipActive]}>
                  <Text style={[styles.chipText, callFilter === c && styles.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {(callFilter === 'All' || callFilter === 'Audio') && (
              <Card style={{ backgroundColor: COLORS.goldSoft }}>
                <Text style={{ color: COLORS.gold, fontWeight: '700' }}>Active call  -  04:32</Text>
                <Text style={{ color: COLORS.text, marginVertical: 4 }}>Priya S.  -  Audio</Text>
                <TouchableOpacity onPress={() => setScreen('console')}><Text style={{ color: COLORS.gold, fontWeight: '700' }}>Return to console</Text></TouchableOpacity>
              </Card>
            )}
            {[
              ['Priya S.','Dec 20 - 9m 05s','5.0','Rs 145.00','Audio'],
              ['Ramesh K.','Dec 20 - 7m 40s','4.5','Rs 138.00','Audio'],
              ['Anita V.','Dec 19 - 8m 10s','5.0','Rs 141.00','Chat'],
              ['Suresh B.','Dec 19 - 5m 02s','4.0','Rs 125.00','Video'],
            ].filter(r => callFilter === 'All' || r[4] === callFilter).map(r => (
              <Card key={r[0]+r[1]}><Text style={styles.cardTitle}>{r[0]}  -  {r[4]}</Text><Text style={styles.mutedText}>{r[1]}</Text><Text style={styles.bodyText}>{r[2]}  -  {r[3]}</Text></Card>
            ))}
            {![...['Audio','Audio','Chat','Video']].includes(callFilter) && callFilter !== 'All' && <Text style={styles.mutedText}>No {callFilter.toLowerCase()} calls.</Text>}
          </>
        )}

        {tab === 'Earnings' && (
          <>
            <Card>
              <Text style={styles.mutedText}>This month (+12%)</Text>
              <Text style={styles.bigAmount}>Rs 118,240</Text>
              <Text style={styles.bodyText}>Level slab: Expert Rs 16/min</Text>
              <Text style={styles.bodyText}>30-day earnings  Peak Rs 11,120</Text>
            </Card>
            <Card>
              <Text style={styles.cardTitle}>Session breakdown</Text>
              {[['10 Dec','9','5.0','Rs 145'],['10 Dec','7','4.5','Rs 135'],['09 Dec','12','5.0','Rs 160'],['09 Dec','5','4.0','Rs 125'],['08 Dec','8','5.0','Rs 140']].map((r,i)=>(<Text key={i} style={styles.bodyText}>{r[0]}  {r[1]}m  {r[2]}  {r[3]}</Text>))}
              <Text style={styles.mutedText}>First-call guarantee Rs 110 bonus</Text>
            </Card>
            <View style={styles.btnRow}>
              <TouchableOpacity onPress={() => setScreen('payouts')} style={[styles.smallBtn,{backgroundColor:COLORS.navy}]}><Text style={styles.btnWhiteText}>Payout details</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.smallBtn,{backgroundColor:COLORS.gold}]}><Text style={styles.goldBtnText}>Download PDF</Text></TouchableOpacity>
            </View>
          </>
        )}

        {tab === 'Profile' && (
          <>
            <Card>
              <View style={styles.profileHeaderRow}>
                <View>
                  <Text style={styles.cardTitle}>{profile.name}</Text>
                  <Text style={styles.mutedText}>{profile.level}  ID: {profile.id}</Text>
                </View>
                <TouchableOpacity onPress={() => setEditingProfile(v => !v)} style={styles.editBtn}>
                  <Text style={styles.editIcon}>✎</Text>
                </TouchableOpacity>
              </View>
              {editingProfile ? (
                <>
                  {([
                    ['name', 'Name'], ['level', 'Level'], ['id', 'Expert ID'], ['specialities', 'Specialities'], ['languages', 'Languages'], ['experience', 'Experience'], ['bio', 'Bio'], ['bank', 'Bank / UPI'],
                  ] as const).map(([key, label]) => (
                    <View key={key}>
                      <Text style={styles.label}>{label}</Text>
                      <TextInput
                        value={profile[key]}
                        onChangeText={(v) => setProfile({ ...profile, [key]: v })}
                        style={styles.input}
                        placeholderTextColor={COLORS.muted}
                      />
                    </View>
                  ))}
                  <TouchableOpacity onPress={() => setEditingProfile(false)} style={styles.goldBtn}>
                    <Text style={styles.goldBtnText}>Save profile</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={styles.bodyText}>Specialities: {profile.specialities}</Text>
                  <Text style={styles.bodyText}>Languages: {profile.languages}</Text>
                  <Text style={styles.bodyText}>Experience: {profile.experience}</Text>
                  <Text style={styles.bodyText}>Bio: {profile.bio}</Text>
                  <Text style={styles.bodyText}>Documents: Verified</Text>
                  <Text style={styles.bodyText}>Bank / UPI: {profile.bank}</Text>
                </>
              )}
            </Card>
            <Card>
              <TouchableOpacity onPress={() => setScreen('availability')}><Text style={styles.menuItem}>Availability / Schedule</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setScreen('remedies')}><Text style={styles.menuItem}>Remedies & Quotations</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setScreen('payouts')}><Text style={styles.menuItem}>Payouts</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setScreen('performance')}><Text style={styles.menuItem}>Performance / Reviews</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setScreen('support')}><Text style={styles.menuItem}>Support - Astrologer help desk & FAQs</Text></TouchableOpacity>
            </Card>
            <TouchableOpacity onPress={onLogout} style={styles.redBtn}><Text style={styles.btnWhiteText}>Logout</Text></TouchableOpacity>
          </>
        )}
      </ScrollView>
      <BottomNav tabs={['Home', 'Calls', 'Earnings', 'Profile']} active={tab} onSelect={(t) => { setTab(t); setScreen('main'); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 16, paddingBottom: 24 },
  endedContainer: { flex: 1, justifyContent: 'center', backgroundColor: COLORS.bg, padding: 24 },
  pageTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  bodyText: { fontSize: 13, color: COLORS.text, marginTop: 4, lineHeight: 19 },
  mutedText: { fontSize: 12, color: COLORS.muted, marginTop: 2, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.text, marginTop: 10, marginBottom: 4 },
  input: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, color: COLORS.text, marginBottom: 6 },
  bigAmount: { fontSize: 28, fontWeight: '700', color: COLORS.navy, marginVertical: 6 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '48%', marginBottom: 0 },
  statVal: { fontSize: 18, fontWeight: '700', color: COLORS.navy, marginTop: 4 },
  goldBtn: { backgroundColor: COLORS.gold, padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  goldBtnText: { color: COLORS.navy, fontWeight: '700', fontSize: 14 },
  redBtn: { backgroundColor: COLORS.red, padding: 14, borderRadius: 8, alignItems: 'center', width: '100%' },
  btnWhiteText: { color: COLORS.text, fontWeight: '700', fontSize: 13 },
  outlineBtn: { padding: 13, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, alignItems: 'center' },
  outlineBtnText: { color: COLORS.navy, fontWeight: '600', fontSize: 14 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  smallBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  textBtn: { flex: 1, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8, alignItems: 'center' },
  textBtnPressed: { backgroundColor: COLORS.goldSoft },
  textBtnText: { color: COLORS.navy, fontWeight: '700', fontSize: 13 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.goldSoft, borderColor: COLORS.gold },
  chipText: { fontSize: 12, color: COLORS.text, fontWeight: '600' },
  chipTextActive: { color: COLORS.text },
  statusPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  modeRow: { flexDirection: 'row', gap: 8 },
  modeBtn: { flex: 1, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 4, alignItems: 'center', borderWidth: 1 },
  modeBtnOn: { backgroundColor: COLORS.goldSoft, borderColor: COLORS.gold },
  modeBtnOff: { backgroundColor: COLORS.card, borderColor: COLORS.border },
  modeEmoji: { fontSize: 15, marginBottom: 1 },
  modeLabel: { fontSize: 10, fontWeight: '700' },
  modeLabelOn: { color: COLORS.gold },
  modeLabelOff: { color: COLORS.text },
  modeState: { fontSize: 8, fontWeight: '700', color: COLORS.muted, marginTop: 1 },
  modeHint: { fontSize: 7, color: COLORS.muted, marginTop: 1 },
  waitItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.border, marginTop: 8 },
  incomingContainer: { flex: 1, backgroundColor: COLORS.goldSoft, justifyContent: 'center', alignItems: 'center', padding: 24 },
  incomingHeader: { color: COLORS.gold, fontSize: 14, fontWeight: '600', marginBottom: 24 },
  avatarRing: { width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: COLORS.gold, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  avatarInitials: { color: COLORS.gold, fontSize: 28, fontWeight: '700' },
  incomingName: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  incomingMeta: { color: COLORS.muted, fontSize: 13, marginTop: 6, textAlign: 'center' },
  incomingTimer: { color: COLORS.gold, fontSize: 14, fontWeight: '700', marginTop: 12 },
  incomingHint: { color: COLORS.muted, fontSize: 12, textAlign: 'center', marginTop: 16 },
  incomingActions: { flexDirection: 'row', gap: 32, marginTop: 32 },
  circleBtn: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center' },
  circleBtnText: { color: COLORS.text, fontWeight: '700' },
  liveHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 44, paddingHorizontal: 16, paddingBottom: 8, backgroundColor: COLORS.goldSoft },
  liveTitle: { color: COLORS.text, fontWeight: '700', fontSize: 13, flex: 1, marginRight: 8 },
  liveTime: { color: COLORS.gold, fontWeight: '700', fontSize: 14 },
  liveSubBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10, backgroundColor: COLORS.goldSoft },
  liveSubText: { color: COLORS.muted, fontSize: 12 },
  segmentRow: { flexDirection: 'row', backgroundColor: COLORS.card, padding: 8, gap: 6, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: COLORS.goldSoft },
  segmentText: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
  segmentTextActive: { color: COLORS.text },
  kundaliBox: { backgroundColor: COLORS.bg, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, marginTop: 8 },
  kundaliText: { fontSize: 13, color: COLORS.navy, fontWeight: '600', marginVertical: 2 },
  viewOnlyBadge: { backgroundColor: COLORS.redSoft, padding: 6, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 8 },
  viewOnlyText: { color: COLORS.red, fontSize: 11, fontWeight: '700' },
  textArea: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, height: 100, textAlignVertical: 'top', marginTop: 8, color: COLORS.text },
  consoleFooter: { padding: 12, backgroundColor: COLORS.card, borderTopWidth: 1, borderTopColor: COLORS.border, alignItems: 'center' },
  menuItem: { fontSize: 14, color: COLORS.text, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  profileHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  editBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.goldSoft, borderWidth: 1, borderColor: COLORS.gold, alignItems: 'center', justifyContent: 'center' },
  editIcon: { fontSize: 18, color: COLORS.navy, fontWeight: '700' },
  statCardPictorial: { alignItems: 'center', paddingVertical: 14 },
  statIcon: { fontSize: 24, marginBottom: 4 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12 },
  weekItem: { alignItems: 'center' },
  weekBar: { width: 16, backgroundColor: COLORS.gold, borderRadius: 4, marginBottom: 4 },
  weekDay: { fontSize: 10, color: COLORS.muted },
  weekVal: { fontSize: 11, color: COLORS.text, fontWeight: '700' },
  ratingRow: { marginTop: 8 },
  ratingItem: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  ratingStar: { width: 24, fontSize: 11, color: COLORS.text, fontWeight: '700' },
  ratingTrack: { flex: 1, height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden' },
  ratingFill: { height: '100%', backgroundColor: COLORS.gold },
  ratingPct: { width: 36, textAlign: 'right', fontSize: 11, color: COLORS.muted },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  scoreItem: { alignItems: 'center', flex: 1 },
  scoreCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: COLORS.goldSoft, borderWidth: 2, borderColor: COLORS.gold, alignItems: 'center', justifyContent: 'center' },
  scorePct: { color: COLORS.navy, fontWeight: '700', fontSize: 12 },
  scoreLabel: { fontSize: 9, color: COLORS.muted, marginTop: 4, textAlign: 'center' },
  reviewItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  reviewAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.goldSoft, alignItems: 'center', justifyContent: 'center' },
  reviewInitials: { color: COLORS.navy, fontWeight: '700', fontSize: 12 },
});
