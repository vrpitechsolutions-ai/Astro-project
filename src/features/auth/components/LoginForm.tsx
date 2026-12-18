import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';

import type {NativeStackNavigationProp} from '@react-navigation/native-stack';

import type {AuthStackParamList} from '../../../app/navigation/AuthNavigator';

type LoginRole = 'user' | 'astrologer';

interface LoginFormProps {
  role: LoginRole;
  onSwitchRole: () => void;
  onGetOTP: (phone: string, role: LoginRole) => void;
}

const COLORS = {
  purple: '#1B1642',
  yellow: '#F4B536',
  violet: '#7047FF',
  muted: '#6B6389',
  white: '#FFFFFF',
  input: '#F7F5FC',
};

export default function LoginForm({
  role,
  onSwitchRole,
  onGetOTP,
}: LoginFormProps) {
  const [phone, setPhone] = useState('');
  const insets = useSafeAreaInsets();
  const [selectedRole, setSelectedRole] = useState<
  'user' | 'astrologer'
>(role);
const [showDropdown, setShowDropdown] = useState(false);

  const isAstrologer = role === 'astrologer';

  const handleGetOTP = () => {
    if (!/^[6-9]\d{9}$/.test(phone)) {
      Alert.alert('Invalid number', 'Enter a valid 10-digit Indian mobile number.');
      return;
    }

   onGetOTP(phone, selectedRole);
  };
  const navigation =
        useNavigation<
              NativeStackNavigationProp<AuthStackParamList>>();
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
        keyboardShouldPersistTaps="handled">

        {/* <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.moon}>☾</Text>
          </View>

          <Text style={styles.brand}>AstroConnect</Text>

          <Text style={styles.tagline}>
            Talk to verified astrologers in minutes
          </Text>
        </View> */}
        {/* Purple Header */}
<View style={styles.header}>

  <View style={styles.logo}>
    <Text style={styles.moon}>☾</Text>
  </View>

  {role === 'astrologer' ? (
    <>
      <Text style={styles.brand}>
        AstroConnect{'\n'}Astrologer
      </Text>

      <Text style={styles.tagline}>
        Astrologer portal
      </Text>
    </>
  ) : (
    <>
      <Text style={styles.brand}>
        AstroConnect
      </Text>

      <Text style={styles.tagline}>
        Talk to verified astrologers in minutes
      </Text>
    </>
  )}

</View>

        <View style={styles.body}>
          <Text style={styles.title}>
            {isAstrologer ? 'Astrologer Login' : 'Welcome'}
          </Text>

          <Text style={styles.subtitle}>
            Enter your mobile number to sign up or log in
          </Text>

          <Text style={styles.label}>Mobile number</Text>

          <View style={styles.phoneRow}>
            <View style={styles.countryCode}>
              <Text style={styles.countryText}>+91</Text>
            </View>

            <TextInput
              style={styles.input}
              placeholder="98765 43210"
              placeholderTextColor="#B8B2C8"
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={text =>
                setPhone(text.replace(/\D/g, ''))
              }
              accessibilityLabel="Mobile number"
            />
          </View>
          {/* Role Selection */}
<View style={styles.roleSection}>
  <Text style={styles.roleLabel}>
    Select account type
  </Text>

  <View style={styles.dropdownContainer}>
    <TouchableOpacity
      style={styles.dropdownButton}
      onPress={() => setShowDropdown(!showDropdown)}>

      <Text style={styles.dropdownText}>
        {selectedRole === 'user' ? 'User' : 'Astrologer'}
      </Text>

      <Text style={styles.dropdownArrow}>
        ▼
      </Text>
    </TouchableOpacity>

    {showDropdown && (
      <View style={styles.dropdownOptions}>

        <TouchableOpacity
          style={styles.dropdownOption}
          onPress={() => {
            setSelectedRole('user');
            setShowDropdown(false);
          }}>
          <Text style={styles.optionText}>User</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.dropdownOption}
          onPress={() => {
            setSelectedRole('astrologer');
            setShowDropdown(false);
          }}>
          <Text style={styles.optionText}>Astrologer</Text>
        </TouchableOpacity>

      </View>
    )}
  </View>
</View>

          <TouchableOpacity
            style={styles.otpButton}
            onPress={handleGetOTP}
            activeOpacity={0.8}>
            <Text style={styles.otpText}>Get OTP</Text>
          </TouchableOpacity>

          <Text style={styles.terms}>
            By continuing you accept our{' '}
            <TouchableOpacity
              onPress={() => navigation.navigate('TermsAndPrivacy')}
              accessibilityRole="link">
              <Text style={styles.link}>Terms and Privacy Policy</Text>
            </TouchableOpacity>

            
          </Text>

          {!isAstrologer && (
            <View style={styles.offer}>
              <Text style={styles.offerLabel}>NEW USER OFFER</Text>
              <Text style={styles.offerText}>
                First 5 min only Rs 5
              </Text>
            </View>
          )}

          <View style={styles.footer}>
  <Text style={styles.footerText}>
    New user?{' '}
  </Text>

  <TouchableOpacity>
    <Text style={styles.footerLink}>
      Registration Page
    </Text>
  </TouchableOpacity>
</View>

          {isAstrologer && (
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() =>
                Alert.alert(
                  'Coming soon',
                  'Astrologer applications will be available soon.',
                )
              }>
              <Text style={styles.link}>Apply as Astrologer</Text>
            </TouchableOpacity>
          )}

          <View style={styles.spacer} />

          {/* <TouchableOpacity
            onPress={onSwitchRole}
            style={styles.bottomLink}>
            <Text style={styles.bottomText}>
              {isAstrologer
                ? 'Are you a user? '
                : 'Are you an astrologer? '}
              <Text style={styles.link}>
                {isAstrologer ? 'User Login' : 'Log in or apply'}
              </Text>
            </Text>
          </TouchableOpacity> */}
          
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    flexGrow: 1,
  },
  // header: {
  //   backgroundColor: COLORS.purple,
  //   paddingHorizontal: 24,
  //   paddingTop: 54,
  //   paddingBottom: 68,
  //   borderBottomLeftRadius: 28,
  //   borderBottomRightRadius: 28,
  // },
  header: {
  backgroundColor: COLORS.purple,
  paddingHorizontal: 24,
  paddingTop: 30,
  paddingBottom: 25,
  borderBottomLeftRadius: 28,
  borderBottomRightRadius: 28,
},
  logo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.violet,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  moon: {
    color: COLORS.yellow,
    fontSize: 32,
    fontWeight: 'bold',
  },
  brand: {
    color: COLORS.white,
    fontSize: 27,
    fontWeight: 'bold',
  },
  tagline: {
    color: '#C5BDE5',
    fontSize: 14,
    marginTop: 5,
  },
  // body: {
  //   flex: 1,
  //   paddingHorizontal: 24,
  //   paddingTop: 26,
  // },
  body: {
  paddingHorizontal: 24,
  paddingTop: 25,
},
  title: {
    color: COLORS.purple,
    fontSize: 27,
    fontWeight: 'bold',
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 5,
    marginBottom: 22,
  },
  label: {
    color: COLORS.muted,
    fontSize: 13,
    marginBottom: 6,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
  },
  countryCode: {
    backgroundColor: COLORS.purple,
    paddingHorizontal: 17,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 50,
  },
  countryText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
  input: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1.5,
    borderColor: '#A394F3',
    backgroundColor: COLORS.input,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: COLORS.purple,
    fontSize: 16,
    minHeight: 50,
  },
  otpButton: {
    backgroundColor: COLORS.yellow,
    borderRadius: 13,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  otpText: {
    color: COLORS.purple,
    fontSize: 16,
    fontWeight: 'bold',
  },
  terms: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 15,
  },
  link: {
    color: COLORS.violet,
    fontWeight: 'bold',
  },
  offer: {
    backgroundColor: COLORS.yellow,
    borderRadius: 13,
    padding: 14,
    marginTop: 20,
  },
  offerLabel: {
    fontSize: 11,
    color: COLORS.purple,
    fontWeight: 'bold',
  },
  offerText: {
    fontSize: 15,
    color: COLORS.purple,
    fontWeight: 'bold',
  },
  applyButton: {
    alignItems: 'center',
    marginTop: 25,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 80,
  },
  bottomLink: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  bottomText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
  },
  roleSection: {
  marginTop: 20,
},

roleLabel: {
  fontSize: 14,
  color: '#6B6389',
  marginBottom: 8,
},

dropdownContainer: {
  position: 'relative',
},

dropdownButton: {
  backgroundColor: '#F7F5FC',
  borderWidth: 1,
  borderColor: '#9785EB',
  borderRadius: 12,
  height: 52,
  paddingHorizontal: 16,
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
},

dropdownText: {
  color: '#1B1642',
  fontSize: 16,
  fontWeight: '500',
},

dropdownArrow: {
  color: '#7047FF',
  fontSize: 12,
},

dropdownOptions: {
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#D7D1E8',
  borderRadius: 12,
  marginTop: 5,
  overflow: 'hidden',
  elevation: 4,
},

dropdownOption: {
  paddingVertical: 14,
  paddingHorizontal: 16,
  borderBottomWidth: 0.5,
  borderBottomColor: '#E5E0F0',
},

optionText: {
  color: '#1B1642',
  fontSize: 15,
},
footer: {
  flexDirection: 'row',
  justifyContent: 'center',
  alignItems: 'center',
  marginTop: 15,
  paddingVertical: 10,
},
footerText: {
  color: '#6B6389',
  fontSize: 14,
},

footerLink: {
  color: '#7047FF',
  fontSize: 14,
  fontWeight: 'bold',
},
});