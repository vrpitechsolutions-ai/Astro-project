import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Pressable, StyleSheet, ScrollView, BackHandler } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../../theme/colors';
import { TopBar, Card, BottomNav, IconBadge } from '../../components/common/UI';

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
        <View style={styles.incomingBadge}>
          <Ionicons name="call" size={14} color={COLORS.goldBright} />
          <Text style={styles.incomingHeader}>Incoming audio call</Text>
        </View>
        <View style={styles.avatarRing}>
          <View style={styles.avatarInner}>
            <Text style={styles.avatarInitials}>PS</Text>
          </View>
        </View>
        <Text style={styles.incomingName}>Priya Sharma</Text>
        <Text style={styles.incomingMeta}>New user  •  Topic: Career  •  First consultation</Text>
        <View style={styles.timerPill}>
          <Ionicons name="time-outline" size={14} color={COLORS.goldBright} />
          <Text style={styles.incomingTimer}>Accept within 0:23</Text>
        </View>
        <Text style={styles.incomingHint}>Kundali and past summary will open once you accept.</Text>
        <View style={styles.incomingActions}>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <TouchableOpacity onPress={() => setScreen('main')} style={[styles.circleBtn, { backgroundColor: COLORS.red }]} activeOpacity={0.85}>
              <Ionicons name="close" size={30} color={COLORS.white} />
            </TouchableOpacity>
            <Text style={styles.circleBtnLabel}>Decline</Text>
          </View>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <TouchableOpacity onPress={() => setScreen('console')} style={[styles.circleBtn, { backgroundColor: COLORS.green }]} activeOpacity={0.85}>
              <Ionicons name="call" size={28} color={COLORS.white} />
            </TouchableOpacity>
            <Text style={styles.circleBtnLabel}>Accept</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => { setIsOnline(false); setScreen('main'); }} style={{ marginTop: 28, padding: 8 }}>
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
              <Text style={styles.liveTitle} numberOfLines={1}>LIVE  Priya Sharma - Career</Text>
            </View>
            <View style={styles.liveTimePill}>
              <Text style={styles.liveTime}>04:33</Text>
            </View>
          </View>
          <View style={styles.liveSubBar}>
            <Text style={styles.liveSubText}>Audio consultation • Rs 15/min</Text>
            <Text style={styles.liveSubText}>User balance Rs 158</Text>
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
                  <Text style={styles.cardTitle}>Lagna Kundali (Saturn highlighted)</Text>
                  <Text style={styles.mutedText}>Born: 14 Aug 1996, 06:42 AM, Hyderabad</Text>
                </View>
              </View>
              <View style={styles.kundaliBox}>
                <Text style={styles.kundaliText}>1 Asc - Su  |  2 Me  |  3 Ve  |  4 Mo</Text>
                <Text style={styles.kundaliText}>5 Ma  |  6 Ra  |  7 Ju  |  10 Sa (R)  |  12 Ke</Text>
              </View>
              <Text style={[styles.cardTitle, { marginTop: 14 }]}>Shani Details</Text>
              <Text style={styles.bodyText}>Placement: 10th house  •  Sade Sati: 2nd phase  •  Dasha: Saturn-Mercury</Text>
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
              <View style={styles.aiDetailList}>
                <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Status: </Text>partly solved</Text>
                <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Previous session: </Text>Nov 12 - Acharya Ravi: Job change delayed by Saturn period</Text>
                <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Prescribed practice: </Text>Remedy - Hanuman chalisa on Saturdays</Text>
                <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Pending booking: </Text>Pooja Shani Shanti quoted Rs 12,100; not yet booked</Text>
              </View>
              <Text style={[styles.mutedText, { marginTop: 8 }]}>No copy or export</Text>
            </Card>
          )}
          {consoleTab === 'Notes' && (
            <Card>
              <Text style={styles.cardTitle}>Prescribe Remedy</Text>
              <View style={styles.chipRow}>
                {['Mantra', 'Fasting', 'Gemstone', 'Donation'].map((c) => (
                  <View key={c} style={styles.chip}><Text style={styles.chipText}>{c}</Text></View>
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
              <View style={styles.waPreviewBox}>
                <View style={styles.cardHeaderInline}>
                  <Ionicons name="logo-whatsapp" size={15} color={COLORS.green} />
                  <Text style={{ color: COLORS.green, fontWeight: '800', fontSize: 12 }}>WhatsApp preview</Text>
                </View>
                <Text style={styles.bodyText}>Pooja: Shani Shanti | Amount: Rs 12,100 | Quote ID Q-1043 | From: Acharya Ravi</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: COLORS.whatsapp, marginTop: 14 }]} activeOpacity={0.85}>
                <Ionicons name="logo-whatsapp" size={17} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>Send on WhatsApp</Text>
              </TouchableOpacity>
            </Card>
          )}
        </ScrollView>

        <View style={styles.consoleFooter}>
          <Text style={styles.mutedText}>Mute  •  Hold  •  Chat  |  Screenshots disabled</Text>
          <TouchableOpacity onPress={() => setScreen('ended')} style={[styles.redBtn, { marginTop: 10 }]} activeOpacity={0.85}>
            <Ionicons name="call" size={17} color={COLORS.white} style={{ transform: [{ rotate: '135deg' }] }} />
            <Text style={styles.primaryBtnText}>End call</Text>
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
        <Text style={[styles.pageTitle, { textAlign: 'center' }]}>Call ended - 9m 05s</Text>
        <Text style={[styles.mutedText, { textAlign: 'center' }]}>Priya Sharma  •  Consultation: Career</Text>
        <Card style={{ marginTop: 18 }}>
          <Text style={styles.mutedText}>Session payout  •  Expert</Text>
          <Text style={styles.bigAmount}>Earned  Rs 145.00</Text>
          <View style={styles.divider} />
          <Text style={styles.bodyText}>Level payout: Expert Rs 16/min</Text>
          <Text style={styles.bodyText}>First-call guarantee bonus</Text>
          <Text style={[styles.mutedText, { marginTop: 8 }]}>Kundali and history are now hidden. AI summary of this call saved for the next astrologer.</Text>
          <Text style={styles.mutedText}>Rating will appear after user submits</Text>
        </Card>
        <TouchableOpacity onPress={() => setScreen('main')} style={styles.primaryBtn} activeOpacity={0.85}>
          <Text style={styles.primaryBtnText}>Back to dashboard</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => { setIsOnline(true); setScreen('main'); }} style={[styles.outlineBtn, { marginTop: 10 }]} activeOpacity={0.8}>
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
            <Text style={styles.mutedText}>2 unread</Text>
            <Text style={styles.seeAllText}>Mark all read</Text>
          </View>
          <Text style={styles.sectionLabel}>TODAY</Text>
          <Card style={styles.notifCard}>
            <IconBadge name="star" color={COLORS.goldBright} bg={COLORS.goldSoft} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Rating 5.0 from Priya S.</Text>
              <Text style={styles.mutedText}>Career consultation - 9m 05s  •  12m ago</Text>
            </View>
          </Card>
          <Card style={styles.notifCard}>
            <IconBadge name="wallet" color={COLORS.green} bg={COLORS.greenSoft} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Payout of Rs 118,240 processed</Text>
              <Text style={styles.mutedText}>Settled to HDFC ****4417 / UPI  •  2h ago</Text>
            </View>
          </Card>
          <Text style={[styles.sectionLabel, { marginTop: 8 }]}>EARLIER</Text>
          <Card style={styles.notifCard}>
            <IconBadge name="trophy" color={COLORS.primary} bg={COLORS.primarySoft} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>You are 40 calls from Expert level</Text>
              <Text style={styles.mutedText}>Keep your rating above 4.6 to unlock Rs 16/min  •  Yesterday</Text>
            </View>
          </Card>
          <Card style={styles.notifCard}>
            <IconBadge name="time" color={COLORS.red} bg={COLORS.redSoft} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Low call duration alert</Text>
              <Text style={styles.mutedText}>Avg call duration is 7m 50s (target 8m)  •  18 Dec</Text>
            </View>
          </Card>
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
              <Text style={{ color: '#451A03', fontWeight: '600', fontSize: 13 }}>support@astroconnect.example</Text>
            </View>
            <View style={[styles.supportRow, { marginTop: 8 }]}>
              <Ionicons name="call-outline" size={16} color="#EA580C" />
              <Text style={{ color: '#451A03', fontWeight: '600', fontSize: 13 }}>+91 1800 123 4567</Text>
            </View>
            <Text style={{ color: '#92400E', fontSize: 12, marginTop: 12 }}>We usually respond within 24 hours.</Text>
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
            <Text style={styles.heroLabel}>NEXT PAYOUT • FRI 26 DEC</Text>
            <Text style={styles.heroAmount}>Rs 118,240</Text>
            <Text style={styles.heroSub}>HDFC ****4417 / UPI</Text>
          </View>
          <Text style={styles.sectionTitle}>Payout history</Text>
          {[['19 Dec', 'Rs 14,620', 'Processing'], ['12 Dec', 'Rs 15,180', 'Paid'], ['05 Dec', 'Rs 14,340', 'Paid'], ['28 Nov', 'Rs 14,100', 'Paid']].map(([d, a, s]) => (
            <Card key={d} style={styles.txCard}>
              <IconBadge name={s === 'Paid' ? 'checkmark-circle' : 'hourglass'} color={s === 'Paid' ? COLORS.green : COLORS.primary} bg={s === 'Paid' ? COLORS.greenSoft : COLORS.goldSoft} />
              <View style={{ flex: 1 }}>
                <Text style={styles.bodyTextStrong}>{d} • HDFC ****4417</Text>
                <Text style={styles.mutedText}>{s}</Text>
              </View>
              <Text style={{ color: s === 'Paid' ? COLORS.green : COLORS.primary, fontWeight: '800', fontSize: 14 }}>{a}</Text>
            </Card>
          ))}
          <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.85}>
            <Ionicons name="download-outline" size={17} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>Download statement PDF</Text>
          </TouchableOpacity>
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
              {quotations.map((q) => (
                <Card key={q.id} style={styles.txCard}>
                  <IconBadge name="receipt-outline" color={q.status === 'Paid' ? COLORS.green : COLORS.primary} bg={q.status === 'Paid' ? COLORS.greenSoft : COLORS.goldSoft} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{q.id} • {q.client}</Text>
                    <Text style={styles.mutedText}>{q.name}  •  {q.amount}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: q.status === 'Paid' ? COLORS.greenSoft : q.status === 'Pending' ? COLORS.goldSoft : COLORS.indigoSoft }]}>
                    <Text style={{ color: q.status === 'Paid' ? COLORS.green : q.status === 'Pending' ? COLORS.primaryDark : COLORS.indigo, fontWeight: '800', fontSize: 10 }}>
                      {q.status}
                    </Text>
                  </View>
                </Card>
              ))}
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
                      onPress={() => {
                        const id = `Q-${1043 + quotations.length}`;
                        setQuotations([{ id, client: 'New client', name: quotation.name || 'Pooja', amount: quotation.amount ? `Rs ${quotation.amount}` : 'Rs 0', status: 'Pending' }, ...quotations]);
                        setQuotation({ name: '', amount: '', note: '' });
                        setNewQuotation(false);
                      }}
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
              {[
                ['Saturday sesame diya', 'Light a sesame oil diya at dusk and chant Om Sham Shanicharaya Namah.'],
                ['Shanti path', 'Recite Shanti path after evening prayers for calm Saturn transit.'],
                ['Charity', 'Donate mustard oil or grains on Saturday with a clear sankalp.'],
              ].map(([title, text]) => (
                <Card key={title}>
                  <View style={styles.cardHeaderInline}>
                    <IconBadge name="flame-outline" size={32} iconSize={16} />
                    <Text style={styles.cardTitle}>{title}</Text>
                  </View>
                  <Text style={styles.bodyText}>{text}</Text>
                </Card>
              ))}
              <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.85}>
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
              <TouchableOpacity onPress={() => setAudioOn((v) => !v)} style={[styles.modeBtn, audioOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                <Ionicons name="call" size={20} color={audioOn ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.modeLabel, audioOn && styles.modeLabelOn]}>Audio</Text>
                <Text style={styles.modeState}>{audioOn ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setChatOn((v) => !v)} style={[styles.modeBtn, chatOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                <Ionicons name="chatbubbles" size={20} color={chatOn ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.modeLabel, chatOn && styles.modeLabelOn]}>Chat</Text>
                <Text style={styles.modeState}>{chatOn ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setVideoOn((v) => !v)} style={[styles.modeBtn, videoOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                <Ionicons name="videocam" size={20} color={videoOn ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.modeLabel, videoOn && styles.modeLabelOn]}>Video</Text>
                <Text style={styles.modeState}>{videoOn ? 'ON' : 'OFF'}</Text>
                <Text style={styles.modeHint}>special users</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.outlineBtn, { marginTop: 12 }]} activeOpacity={0.8}>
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
          <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Save availability</Text>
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
              <Text style={styles.statVal}>1,420</Text>
              <Text style={styles.mutedText}>Calls attended</Text>
              <Text style={styles.statSub}>860 / 500 target</Text>
            </Card>
            <Card style={styles.statCard}>
              <IconBadge name="time" color={COLORS.primary} bg={COLORS.goldSoft} />
              <Text style={styles.statVal}>8m 12s</Text>
              <Text style={styles.mutedText}>Avg duration</Text>
              <Text style={styles.statSub}>7m 50s / 8m target</Text>
            </Card>
            <Card style={styles.statCard}>
              <IconBadge name="star" color={COLORS.goldBright} bg={COLORS.goldSoft} />
              <Text style={styles.statVal}>4.9/5</Text>
              <Text style={styles.mutedText}>Rating</Text>
              <Text style={styles.statSub}>4.7 / 4.6 target</Text>
            </Card>
            <Card style={styles.statCard}>
              <IconBadge name="wallet" color={COLORS.obsidian} bg={COLORS.bgElevated} />
              <Text style={styles.statVal}>Rs 1,640</Text>
              <Text style={styles.mutedText}>Today's earnings</Text>
              <Text style={styles.statSub}>Expert Rs 16/min</Text>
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
            {[['PS', '5.0', '2h ago', 'Calm, accurate career guidance and clear timing.'], ['RK', '4.5', 'Yesterday', 'Practical Saturday remedies without any pressure.'], ['AV', '5.0', '2d ago', 'Explained my Saturn dasha patiently and clearly.']].map(([ini, rating, time, text]) => (
              <View key={ini} style={styles.reviewItem}>
                <View style={styles.reviewAvatar}><Text style={styles.reviewInitials}>{ini}</Text></View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.bodyTextStrong}>{ini}</Text>
                    <Ionicons name="star" size={12} color={COLORS.goldBright} />
                    <Text style={styles.bodyTextStrong}>{rating}</Text>
                    <Text style={styles.mutedText}>• {time}</Text>
                  </View>
                  <Text style={styles.mutedText}>{text}</Text>
                </View>
              </View>
            ))}
          </Card>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TopBar
        title="AstroConnect"
        rightText={tab === 'Home' ? 'Test Call' : undefined}
        onRightPress={() => setScreen('incoming')}
      />
      <ScrollView contentContainerStyle={[styles.scrollWithNav, { padding: 12, paddingBottom: 20 }]}>
        {tab === 'Home' && (
          <>
            {/* Compact Luxury Light-Orange Hero Banner */}
            <View style={styles.astroHeroBanner}>
              <View style={styles.astroHeroTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.astroHeroGreeting}>Namaste, Acharya Ravi</Text>
                  <View style={styles.astroHeroMetaRow}>
                    <Ionicons name="trophy" size={12} color="#D97706" />
                    <Text style={styles.astroHeroMeta}>Expert • Top 3% this week</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setIsOnline((v) => !v)}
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
                  <Text style={styles.astroKpiVal}>₹1,640</Text>
                  <Text style={styles.astroKpiLbl}>Today</Text>
                </View>
                <View style={styles.astroKpiTile}>
                  <Text style={styles.astroKpiVal}>4.9 ★</Text>
                  <Text style={styles.astroKpiLbl}>Rating</Text>
                </View>
                <View style={styles.astroKpiTile}>
                  <Text style={styles.astroKpiVal}>1,420</Text>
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
                <TouchableOpacity onPress={() => setAudioOn((v) => !v)} style={[styles.modeBtn, { paddingVertical: 9 }, audioOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                  <Ionicons name="call" size={16} color={audioOn ? COLORS.primary : COLORS.muted} />
                  <Text style={[styles.modeLabel, { fontSize: 11, marginTop: 2 }, audioOn && styles.modeLabelOn]}>Audio</Text>
                  <Text style={[styles.modeState, { fontSize: 9 }]}>{audioOn ? 'ON' : 'OFF'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setChatOn((v) => !v)} style={[styles.modeBtn, { paddingVertical: 9 }, chatOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
                  <Ionicons name="chatbubbles" size={16} color={chatOn ? COLORS.primary : COLORS.muted} />
                  <Text style={[styles.modeLabel, { fontSize: 11, marginTop: 2 }, chatOn && styles.modeLabelOn]}>Chat</Text>
                  <Text style={[styles.modeState, { fontSize: 9 }]}>{chatOn ? 'ON' : 'OFF'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setVideoOn((v) => !v)} style={[styles.modeBtn, { paddingVertical: 9 }, videoOn ? styles.modeBtnOn : styles.modeBtnOff]} activeOpacity={0.8}>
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
              ) : waiting.map((w) => (
                <View key={w.id} style={[styles.waitItem, { paddingTop: 9, marginTop: 8 }]}>
                  <View style={styles.waitAvatar}>
                    <Text style={styles.waitAvatarText}>{w.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.bodyTextStrong, { fontSize: 13 }]}>{w.name}</Text>
                    <Text style={[styles.mutedText, { fontSize: 11, marginTop: 0 }]}>{w.topic} • {w.type} • {w.wait}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 5 }}>
                    <TouchableOpacity onPress={() => { setWaiting([]); setScreen('console'); }} style={[styles.waitActionBtn, { backgroundColor: COLORS.green, paddingHorizontal: 10, paddingVertical: 7 }]} activeOpacity={0.85}>
                      <Text style={styles.primaryBtnTextSm}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setWaiting(waiting.filter((x) => x.id !== w.id))} style={[styles.waitActionBtn, { backgroundColor: COLORS.red, paddingHorizontal: 10, paddingVertical: 7 }]} activeOpacity={0.85}>
                      <Text style={styles.primaryBtnTextSm}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </Card>
          </>
        )}

        {tab === 'Calls' && (
          <>
            <Text style={styles.pageTitle}>Calls</Text>
            <View style={styles.chipRow}>
              {(['All', 'Audio', 'Chat', 'Video'] as const).map((c) => (
                <TouchableOpacity key={c} onPress={() => setCallFilter(c)} style={[styles.chip, callFilter === c && styles.chipActive]} activeOpacity={0.75}>
                  <Text style={[styles.chipText, callFilter === c && styles.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {(callFilter === 'All' || callFilter === 'Audio') && (
              <Card style={{ backgroundColor: '#FFE8C2', borderColor: '#F5C478', borderWidth: 1.5 }}>
                <View style={styles.sectionHeaderRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={styles.liveDot} />
                    <Text style={{ color: '#C2410C', fontWeight: '800', fontSize: 13 }}>Active call • 04:32</Text>
                  </View>
                </View>
                <Text style={{ color: '#451A03', fontSize: 16, fontWeight: '800', marginBottom: 10 }}>Priya S.  •  Audio</Text>
                <TouchableOpacity onPress={() => setScreen('console')} style={styles.offerHeroBtn} activeOpacity={0.85}>
                  <Text style={styles.offerHeroBtnText}>Return to console</Text>
                  <Ionicons name="arrow-forward" size={14} color={COLORS.white} />
                </TouchableOpacity>
              </Card>
            )}
            {[
              ['Priya S.', 'Dec 20 - 9m 05s', '5.0', 'Rs 145.00', 'Audio'],
              ['Ramesh K.', 'Dec 20 - 7m 40s', '4.5', 'Rs 138.00', 'Audio'],
              ['Anita V.', 'Dec 19 - 8m 10s', '5.0', 'Rs 141.00', 'Chat'],
              ['Suresh B.', 'Dec 19 - 5m 02s', '4.0', 'Rs 125.00', 'Video'],
            ].filter((r) => callFilter === 'All' || r[4] === callFilter).map((r) => (
              <Card key={r[0] + r[1]} style={styles.txCard}>
                <IconBadge name={r[4] === 'Audio' ? 'call' : r[4] === 'Chat' ? 'chatbubbles' : 'videocam'} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{r[0]} • {r[4]}</Text>
                  <Text style={styles.mutedText}>{r[1]}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.bodyTextStrong}>{r[3]}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Ionicons name="star" size={11} color={COLORS.goldBright} />
                    <Text style={styles.mutedText}>{r[2]}</Text>
                  </View>
                </View>
              </Card>
            ))}
          </>
        )}

        {tab === 'Earnings' && (
          <>
            <View style={styles.obsidianHero}>
              <Text style={styles.heroLabel}>THIS MONTH (+12%)</Text>
              <Text style={styles.heroAmount}>Rs 118,240</Text>
              <Text style={styles.heroSub}>Level slab: Expert Rs 16/min  •  Peak Rs 11,120</Text>
            </View>
            <Card>
              <Text style={[styles.cardTitle, { marginBottom: 8 }]}>Session breakdown</Text>
              {[['10 Dec', '9', '5.0', 'Rs 145'], ['10 Dec', '7', '4.5', 'Rs 135'], ['09 Dec', '12', '5.0', 'Rs 160'], ['09 Dec', '5', '4.0', 'Rs 125'], ['08 Dec', '8', '5.0', 'Rs 140']].map((r, i) => (
                <View key={i} style={styles.breakdownRow}>
                  <Text style={styles.bodyText}>{r[0]}</Text>
                  <Text style={styles.mutedText}>{r[1]}m</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Ionicons name="star" size={11} color={COLORS.goldBright} />
                    <Text style={styles.bodyTextStrong}>{r[2]}</Text>
                  </View>
                  <Text style={[styles.bodyTextStrong, { color: COLORS.green }]}>{r[3]}</Text>
                </View>
              ))}
              <Text style={[styles.mutedText, { marginTop: 8 }]}>First-call guarantee Rs 110 bonus</Text>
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
                  <Text style={styles.cardTitle}>{profile.name}</Text>
                  <Text style={styles.mutedText}>{profile.level}  •  ID: {profile.id}</Text>
                </View>
                <TouchableOpacity onPress={() => setEditingProfile((v) => !v)} style={styles.editBtn} activeOpacity={0.8}>
                  <Ionicons name={editingProfile ? 'close' : 'create-outline'} size={18} color={COLORS.primaryDark} />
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
                  <TouchableOpacity onPress={() => setEditingProfile(false)} style={styles.primaryBtn} activeOpacity={0.85}>
                    <Text style={styles.primaryBtnText}>Save profile</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={{ marginTop: 8, gap: 3 }}>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Specialities: </Text>{profile.specialities}</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Languages: </Text>{profile.languages}</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Experience: </Text>{profile.experience}</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Bio: </Text>{profile.bio}</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Documents: </Text>Verified</Text>
                  <Text style={styles.bodyText}><Text style={styles.bodyTextStrong}>Bank / UPI: </Text>{profile.bank}</Text>
                </View>
              )}
            </Card>
            <Card style={{ paddingVertical: 6 }}>
              {[
                { label: 'Availability / Schedule', icon: 'calendar-outline' as const, onPress: () => setScreen('availability') },
                { label: 'Remedies & Quotations', icon: 'flame-outline' as const, onPress: () => setScreen('remedies') },
                { label: 'Payouts', icon: 'wallet-outline' as const, onPress: () => setScreen('payouts') },
                { label: 'Performance / Reviews', icon: 'stats-chart-outline' as const, onPress: () => setScreen('performance') },
                { label: 'Support - Help desk & FAQs', icon: 'help-circle-outline' as const, onPress: () => setScreen('support') },
              ].map((m, idx, arr) => (
                <TouchableOpacity key={m.label} onPress={m.onPress} style={[styles.menuRow, idx === arr.length - 1 && { borderBottomWidth: 0 }]} activeOpacity={0.7}>
                  <IconBadge name={m.icon} size={34} iconSize={16} />
                  <Text style={[styles.menuLabel, { flex: 1 }]}>{m.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.muted} />
                </TouchableOpacity>
              ))}
            </Card>
            <TouchableOpacity onPress={onLogout} style={styles.logoutBtn} activeOpacity={0.85}>
              <Ionicons name="log-out-outline" size={18} color={COLORS.red} />
              <Text style={styles.logoutBtnText}>Logout</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
      <BottomNav tabs={['Home', 'Calls', 'Earnings', 'Profile']} active={tab} onSelect={(t) => { setTab(t); setScreen('main'); }} />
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
