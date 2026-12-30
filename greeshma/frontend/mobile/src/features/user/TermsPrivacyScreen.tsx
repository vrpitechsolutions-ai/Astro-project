import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface TermsPrivacyScreenProps {
  onBack: () => void;
}

const SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing or using AstroConnect, you agree to be bound by these Terms of Service and Privacy Policy. If you do not agree, please discontinue using the application.',
  },
  {
    title: '2. Nature of Astrology Consultations',
    body: 'All astrology, tarot, numerology, Vastu, and kundali consultations are provided for spiritual guidance and informational purposes only. AstroConnect does not guarantee specific outcomes and does not replace licensed medical, legal, psychological, or financial advice.',
  },
  {
    title: '3. Wallet, Pricing & Refunds',
    body: 'Consultations are billed per minute at the astrologer’s displayed rate. Wallet recharges are non-transferable. Refunds are issued only for verified technical failures or dropped sessions where service was not delivered, subject to review within 7 business days.',
  },
  {
    title: '4. User Conduct & Safety',
    body: 'Users must maintain respectful communication during chat, audio, and video sessions. Harassment, abusive language, sharing of explicit content, or attempts to solicit off-platform payments will result in immediate account suspension.',
  },
  {
    title: '5. Privacy & Data Protection',
    body: 'We collect only the information required to deliver your account, birth chart (Kundali), wallet transactions, and consultation history. Your personal details and birth data are encrypted in transit and never sold to third parties.',
  },
  {
    title: '6. Account Deletion & Contact',
    body: 'You may request data export or permanent account deletion at any time through Help & Support. For legal or privacy inquiries, contact support@astroconnect.in.',
  },
];

export function TermsPrivacyScreen({ onBack }: TermsPrivacyScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color="#3B2400" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Privacy</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.updated}>Last updated: December 2026</Text>
        {SECTIONS.map((section) => (
          <View key={section.title} style={styles.card}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionBody}>{section.body}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF9EC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EFE3C8',
    backgroundColor: '#FFFDF7',
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF3D6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#3B2400' },
  content: { padding: 16, paddingBottom: 32 },
  updated: { fontSize: 12, color: '#7A6848', marginBottom: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#EFE3C8',
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#3B2400', marginBottom: 6 },
  sectionBody: { fontSize: 13, lineHeight: 19, color: '#5A4A2E' },
});
