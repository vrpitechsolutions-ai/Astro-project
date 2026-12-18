
// import React, {useEffect, useRef, useState} from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   StyleSheet,
//   Keyboard,
//   ActivityIndicator,
//   Alert,
//   ScrollView,
// } from 'react-native';
// import type {TextInputInstance} from 'react-native';

// import {NativeStackScreenProps} from '@react-navigation/native-stack';
// import {AuthStackParamList} from '../../../app/navigation/AuthNavigator';

// type Props = NativeStackScreenProps<
//   AuthStackParamList,
//   'OTPVerification'
// >;

// const COLORS = {
//   purple: '#1B1642',
//   yellow: '#F4B536',
//   violet: '#7047FF',
//   muted: '#6B6389',
//   white: '#FFFFFF',
//   input: '#F7F5FC',
// };

// const OTP_LENGTH = 6;
// const RESEND_SECONDS = 30;

// export default function OTPVerificationScreen({
//   navigation,
//   route,
// }: Props) {
//   const {phone, role} = route.params;

//   const [otp, setOtp] = useState('');
//   const [seconds, setSeconds] = useState(RESEND_SECONDS);
//   const [loading, setLoading] = useState(false);

//   const inputRef = useRef<TextInputInstance>(null);

//   useEffect(() => {
//     if (seconds <= 0) {
//       return;
//     }

//     const timer = setTimeout(() => {
//       setSeconds(previous => previous - 1);
//     }, 1000);

//     return () => clearTimeout(timer);
//   }, [seconds]);

//   const handleOTPChange = (value: string) => {
//     const cleaned = value.replace(/\D/g, '').slice(0, OTP_LENGTH);

//     setOtp(cleaned);

//     if (cleaned.length === OTP_LENGTH) {
//       Keyboard.dismiss();
//     }
//   };

//   const handleVerify = async () => {
//     if (otp.length !== OTP_LENGTH) {
//       Alert.alert('Invalid OTP', 'Please enter the 6-digit OTP.');
//       return;
//     }

//     // TODO: Replace with real backend OTP verification.
//     setLoading(true);

//     try {
//       Alert.alert(
//         'OTP Verification',
//         'Backend verification is not connected yet.',
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleResend = () => {
//     if (seconds > 0) {
//       return;
//     }

//     // TODO: Call backend resend OTP API.
//     setOtp('');
//     setSeconds(RESEND_SECONDS);

//     Alert.alert(
//       'Resend OTP',
//       'OTP resend API is not connected yet.',
//     );
//   };

//   const isAstrologer = role === 'astrologer';

//   return (
//     <ScrollView
//       style={styles.container}
//       contentContainerStyle={styles.content}
//       keyboardShouldPersistTaps="handled">

//       {/* Header */}
//       <View style={styles.header}>
//         <View style={styles.logo}>
//           <Text style={styles.moon}>☾</Text>
//         </View>

//         <Text style={styles.brand}>AstroConnect</Text>

//         <Text style={styles.tagline}>
//           Talk to verified astrologers in minutes
//         </Text>
//       </View>

//       {/* OTP Content */}
//       <View style={styles.body}>
//         <Text style={styles.title}>Verify OTP</Text>

//         <Text style={styles.subtitle}>
//           Enter the 6-digit verification code for your
//           {isAstrologer ? ' astrologer' : ' user'} account.
//         </Text>

//         <Text style={styles.phone}>+91 {phone}</Text>

//         <TouchableOpacity
//           onPress={() => navigation.goBack()}
//           style={styles.changeNumber}>
//           <Text style={styles.link}>Change mobile number</Text>
//         </TouchableOpacity>

//         {/* OTP Boxes */}
//         <TouchableOpacity
//           activeOpacity={1}
//           style={styles.otpContainer}
//           onPress={() => inputRef.current?.focus()}>

//           {Array.from({length: OTP_LENGTH}).map((_, index) => (
//             <View
//               key={index}
//               style={[
//                 styles.otpBox,
//                 otp.length === index && styles.activeBox,
//               ]}>
//               <Text style={styles.otpDigit}>
//                 {otp[index] || ''}
//               </Text>
//             </View>
//           ))}

//           <TextInput
//             ref={inputRef}
//             value={otp}
//             onChangeText={handleOTPChange}
//             keyboardType="number-pad"
//             maxLength={OTP_LENGTH}
//             textContentType="oneTimeCode"
//             autoComplete="sms-otp"
//             style={styles.hiddenInput}
//             caretHidden
//             accessibilityLabel="Enter six digit verification code"
//           />
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={[
//             styles.verifyButton,
//             (otp.length !== OTP_LENGTH || loading) &&
//               styles.disabledButton,
//           ]}
//           disabled={otp.length !== OTP_LENGTH || loading}
//           onPress={handleVerify}>

//           {loading ? (
//             <ActivityIndicator color={COLORS.purple} />
//           ) : (
//             <Text style={styles.verifyText}>Verify OTP</Text>
//           )}
//         </TouchableOpacity>

//         <View style={styles.resendContainer}>
//           <Text style={styles.resendText}>
//             Didn't receive the code?{' '}
//           </Text>

//           {seconds > 0 ? (
//             <Text style={styles.timer}>
//               Resend in {seconds}s
//             </Text>
//           ) : (
//             <TouchableOpacity onPress={handleResend}>
//               <Text style={styles.link}>Resend OTP</Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         <Text style={styles.helpText}>
//           Please check your SMS messages for the verification code.
//         </Text>
//       </View>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: COLORS.white,
//   },

//   content: {
//     flexGrow: 1,
//   },

//   header: {
//     backgroundColor: COLORS.purple,
//     paddingHorizontal: 24,
//     paddingTop: 70,
//     paddingBottom: 55,
//     borderBottomLeftRadius: 28,
//     borderBottomRightRadius: 28,
//   },

//   logo: {
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     backgroundColor: COLORS.violet,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: 18,
//   },

//   moon: {
//     color: COLORS.yellow,
//     fontSize: 32,
//     fontWeight: 'bold',
//   },

//   brand: {
//     color: COLORS.white,
//     fontSize: 27,
//     fontWeight: 'bold',
//   },

//   tagline: {
//     color: '#C5BDE5',
//     fontSize: 14,
//     marginTop: 5,
//   },

//   body: {
//     flex: 1,
//     paddingHorizontal: 24,
//     paddingTop: 30,
//   },

//   title: {
//     fontSize: 27,
//     fontWeight: 'bold',
//     color: COLORS.purple,
//   },

//   subtitle: {
//     fontSize: 14,
//     color: COLORS.muted,
//     marginTop: 10,
//     lineHeight: 21,
//   },

//   phone: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     color: COLORS.purple,
//     marginTop: 16,
//   },

//   changeNumber: {
//     marginTop: 8,
//   },

//   link: {
//     color: COLORS.violet,
//     fontWeight: 'bold',
//     fontSize: 13,
//   },

//   otpContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginTop: 35,
//     position: 'relative',
//   },

//   otpBox: {
//     width: '14%',
//     aspectRatio: 0.85,
//     borderWidth: 1.5,
//     borderColor: '#D7D1E8',
//     borderRadius: 10,
//     backgroundColor: COLORS.input,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   activeBox: {
//     borderColor: COLORS.violet,
//   },

//   otpDigit: {
//     fontSize: 22,
//     fontWeight: 'bold',
//     color: COLORS.purple,
//   },

//   hiddenInput: {
//     position: 'absolute',
//     width: '100%',
//     height: '100%',
//     opacity: 0.01,
//     color: 'transparent',
//   },

//   verifyButton: {
//     backgroundColor: COLORS.yellow,
//     paddingVertical: 16,
//     borderRadius: 13,
//     alignItems: 'center',
//     marginTop: 30,
//   },

//   disabledButton: {
//     opacity: 0.5,
//   },

//   verifyText: {
//     color: COLORS.purple,
//     fontSize: 16,
//     fontWeight: 'bold',
//   },

//   resendContainer: {
//     flexDirection: 'row',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 25,
//     flexWrap: 'wrap',
//   },

//   resendText: {
//     color: COLORS.muted,
//     fontSize: 13,
//   },

//   timer: {
//     color: COLORS.purple,
//     fontWeight: 'bold',
//     fontSize: 13,
//   },

//   helpText: {
//     textAlign: 'center',
//     color: COLORS.muted,
//     fontSize: 12,
//     marginTop: 30,
//   },
// });

import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  ActivityIndicator,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import type {TextInputInstance} from 'react-native';

import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList} from '../../../app/navigation/AuthNavigator';

type Props = NativeStackScreenProps<
  AuthStackParamList,
  'OTPVerification'
>;

const COLORS = {
  purple: '#1B1642',
  yellow: '#F4B536',
  violet: '#7047FF',
  muted: '#6B6389',
  white: '#FFFFFF',
  input: '#F7F5FC',
  border: '#9785EB',
  warning: '#FFF1D2',
  warningTitle: '#946000',
};

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

export default function OTPVerificationScreen({
  navigation,
  route,
}: Props) {
  const {phone, role} = route.params;

  const [otp, setOtp] = useState('');
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [loading, setLoading] = useState(false);
  const [showError, setShowError] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);

  const inputRef = useRef<TextInputInstance>(null);

  const maskedPhone = (() => {
    const digits = String(phone).replace(/\D/g, '');
    const local = digits.slice(-10);

    if (local.length !== 10) {
      return String(phone);
    }

    return `${local.slice(0, 2)}XXXX XX${local.slice(-2)}`;
  })();

  useEffect(() => {
    if (seconds <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setSeconds(previous => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [seconds]);

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (blockedUntil === null) {
      return;
    }

    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [blockedUntil]);

  const remainingBlockSeconds = blockedUntil
    ? Math.max(0, Math.ceil((blockedUntil - now) / 1000))
    : 0;

  const isBlocked = remainingBlockSeconds > 0;

  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const remaining = totalSeconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(
      remaining,
    ).padStart(2, '0')}`;
  };

  const handleOTPChange = (value: string) => {
    if (isBlocked) {
      return;
    }

    const cleaned = value.replace(/\D/g, '').slice(0, OTP_LENGTH);

    setOtp(cleaned);
    setShowError(false);

    if (cleaned.length === OTP_LENGTH) {
      Keyboard.dismiss();
    }
  };

  const handleVerify = async () => {
    if (loading || isBlocked) {
      return;
    }

    if (otp.length !== OTP_LENGTH) {
      Alert.alert('Invalid OTP', 'Please enter the 6-digit OTP.');
      return;
    }

    setLoading(true);

    try {
     

      Alert.alert(
        'OTP Verification',
        'Backend verification is not connected yet.',
      );
    } catch (error) {
      Alert.alert('Error', 'Unable to verify OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleWrongOTP = () => {
    const attempts = wrongAttempts + 1;

    setWrongAttempts(attempts);
    setShowError(true);
    setOtp('');

    if (attempts >= 3) {
      setBlockedUntil(Date.now() + 10 * 60 * 1000);
      setNow(Date.now());
      Keyboard.dismiss();
    }
  };

  const handleResend = () => {
    if (seconds > 0 || isBlocked) {
      return;
    }

    

    Alert.alert(
      'Resend OTP',
      'OTP resend API is not connected yet.',
    );
  };

  const handleChangeNumber = () => {
    Keyboard.dismiss();
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">

        {/* Purple Header */}
        <View style={styles.header}>

          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            accessibilityLabel="Go back">

            <Text style={styles.backArrow}>‹</Text>

          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            Verify OTP
          </Text>

          <Text style={styles.headerSubtitle}>
            Code sent to +91 {maskedPhone}
          </Text>

        </View>

        {/* Main Content */}
        <View style={styles.body}>

          <Text style={styles.inputLabel}>
            Enter the 6-digit code
          </Text>

          {/* OTP Boxes */}
          <TouchableOpacity
            activeOpacity={1}
            style={styles.otpContainer}
            onPress={() => {
              if (!isBlocked) {
                inputRef.current?.focus();
              }
            }}>

            {Array.from({length: OTP_LENGTH}).map((_, index) => (
              <View
                key={index}
                style={[
                  styles.otpBox,
                  otp.length === index && styles.activeBox,
                ]}>

                <Text style={styles.otpDigit}>
                  {otp[index] || ''}
                </Text>

              </View>
            ))}

            <TextInput
              ref={inputRef}
              value={otp}
              onChangeText={handleOTPChange}
              keyboardType="number-pad"
              maxLength={OTP_LENGTH}
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              style={styles.hiddenInput}
              caretHidden
              editable={!isBlocked}
              accessibilityLabel="Enter six digit verification code"
            />

          </TouchableOpacity>

          {/* Resend Timer */}
          <View style={styles.resendContainer}>

            {isBlocked ? (
              <Text style={styles.timer}>
                Try again in {formatTime(remainingBlockSeconds)}
              </Text>
            ) : seconds > 0 ? (
              <Text style={styles.timer}>
                Resend OTP in {formatTime(seconds)}
              </Text>
            ) : (
              <TouchableOpacity onPress={handleResend}>
                <Text style={styles.resendLink}>
                  Resend OTP
                </Text>
              </TouchableOpacity>
            )}

          </View>

          {/* Verify Button */}
          <TouchableOpacity
            style={[
              styles.verifyButton,
              isBlocked && styles.disabledButton,
            ]}
            disabled={loading || isBlocked}
            onPress={handleVerify}>

            {loading ? (
              <ActivityIndicator color={COLORS.purple} />
            ) : (
              <Text style={styles.verifyText}>
                Verify and continue
              </Text>
            )}

          </TouchableOpacity>

          {/* Wrong OTP Warning */}
          {showError && (
            <View style={styles.warningBox}>

              <Text style={styles.warningTitle}>
                Wrong code
              </Text>

              <Text style={styles.warningText}>
                {isBlocked
                  ? 'Too many wrong attempts. Try again after 10 minutes.'
                  : 'Check the code and try again. 3 wrong tries will block OTP for 10 minutes.'}
              </Text>

            </View>
          )}

          {/* Bottom Change Number */}
          <View style={styles.bottomContainer}>

            <TouchableOpacity
              onPress={handleChangeNumber}>

              <Text style={styles.changeNumberText}>
                Change number
              </Text>

            </TouchableOpacity>

          </View>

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

  content: {
    flexGrow: 1,
  },

  header: {
    backgroundColor: COLORS.purple,
    paddingHorizontal: 24,
    paddingTop: 38,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },

  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    marginBottom: 12,
  },

  backArrow: {
    color: COLORS.white,
    fontSize: 36,
    fontWeight: '300',
    lineHeight: 40,
  },

  headerTitle: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: 'bold',
  },

  headerSubtitle: {
    color: '#C5BDE5',
    fontSize: 14,
    marginTop: 5,
  },

  body: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
  },

  inputLabel: {
    fontSize: 15,
    color: COLORS.muted,
    marginBottom: 16,
  },

  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
  },

  otpBox: {
    width: '13.5%',
    height: 54,
    borderWidth: 1.3,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.input,
    justifyContent: 'center',
    alignItems: 'center',
  },

  activeBox: {
    borderColor: COLORS.violet,
  },

  otpDigit: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.purple,
  },

  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0.01,
    color: 'transparent',
  },

  resendContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },

  timer: {
    color: COLORS.muted,
    fontSize: 14,
  },

  resendLink: {
    color: COLORS.violet,
    fontSize: 14,
    fontWeight: '600',
  },

  verifyButton: {
    backgroundColor: COLORS.yellow,
    height: 55,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25,
  },

  disabledButton: {
    opacity: 0.5,
  },

  verifyText: {
    color: COLORS.purple,
    fontSize: 17,
    fontWeight: 'bold',
  },

  warningBox: {
    backgroundColor: COLORS.warning,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginTop: 20,
  },

  warningTitle: {
    color: COLORS.warningTitle,
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 3,
  },

  warningText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 16,
  },

  bottomContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 24,
  },

  changeNumberText: {
    color: COLORS.violet,
    fontSize: 14,
    fontWeight: '600',
  },
});