import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';

import {useNavigation} from '@react-navigation/native';

const COLORS = {
  purple: '#1B1642',
  yellow: '#F4B536',
  violet: '#7047FF',
  white: '#FFFFFF',
  muted: '#6B6389',
  background: '#F7F5FC',
};

export default function TermsScreen() {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <StatusBar
        // backgroundColor={COLORS.purple}
        barStyle="light-content"
      />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Terms & Conditions
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>

        <Text style={styles.brand}>AstroConnect</Text>

        <Text style={styles.subtitle}>
          Terms & Conditions
        </Text>

        {/* <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Draft content for development only.
            Replace with approved legal terms before release.
          </Text>
        </View> */}

        <Text style={styles.sectionTitle}>
          1. Introduction
        </Text>

        <Text style={styles.paragraph}>
          AstroConnect is designed to connect users with
          astrologers through a mobile application.
          The final terms will explain the conditions
          governing access to and use of the service.
        </Text>

        <Text style={styles.sectionTitle}>
          2. User Accounts
        </Text>

        <Text style={styles.paragraph}>
          The final terms should explain account
          registration, mobile number verification,
          account security, and user responsibilities.
        </Text>

        <Text style={styles.sectionTitle}>
          3. Astrologer Accounts
        </Text>

        <Text style={styles.paragraph}>
          The final terms should describe astrologer
          eligibility, verification, application review,
          and professional conduct requirements.
        </Text>

        <Text style={styles.sectionTitle}>
          4. Consultations
        </Text>

        <Text style={styles.paragraph}>
          The final terms should explain how consultations
          work, the nature of astrology-related guidance,
          and any applicable service limitations.
        </Text>

        <Text style={styles.sectionTitle}>
          5. Payments and Refunds
        </Text>

        <Text style={styles.paragraph}>
          The final terms should describe consultation
          pricing, promotional offers, payment processing,
          cancellation rules, and refund eligibility.
        </Text>

        <Text style={styles.sectionTitle}>
          6. Account Suspension
        </Text>

        <Text style={styles.paragraph}>
          The final terms should define prohibited
          activities and the circumstances under which
          accounts may be restricted or suspended.
        </Text>

        <Text style={styles.sectionTitle}>
          7. Contact and Support
        </Text>

        <Text style={styles.paragraph}>
          Add the official business name, contact
          information, and support or grievance
          contact details here.
        </Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            © AstroConnect
          </Text>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },

  header: {
    backgroundColor: COLORS.purple,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },

  backButton: {
    marginRight: 16,
    paddingHorizontal: 6,
  },

  backText: {
    fontSize: 32,
    color: COLORS.white,
  },

  headerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: 'bold',
  },

  content: {
    padding: 24,
    paddingBottom: 50,
  },

  brand: {
    color: COLORS.purple,
    fontSize: 26,
    fontWeight: 'bold',
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 5,
    marginBottom: 24,
  },

  notice: {
    backgroundColor: '#FFF3D5',
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
  },

  noticeText: {
    color: COLORS.purple,
    fontSize: 13,
    lineHeight: 20,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: COLORS.purple,
    marginTop: 22,
    marginBottom: 10,
  },

  paragraph: {
    fontSize: 14,
    lineHeight: 23,
    color: COLORS.muted,
  },

  footer: {
    marginTop: 40,
    borderTopWidth: 1,
    borderTopColor: '#E5E1EF',
    paddingTop: 20,
    alignItems: 'center',
  },

  footerText: {
    color: COLORS.muted,
    fontSize: 12,
  },
});