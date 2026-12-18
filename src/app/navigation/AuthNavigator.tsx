import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import UserLoginScreen from '../../features/auth/screens/UserLoginScreen';
import AstrologerLoginScreen from '../../features/auth/screens/AstrologerLoginScreen';
import OTPVerificationScreen from '../../features/auth/screens/OTPVerficationScreen';
// import PrivacyScreen from '../../features/auth/screens/PrivacyScreen';
import TermsScreen from '../../features/auth/screens/TermsAndPrivacyScreen';
export type AuthStackParamList = {
  UserLogin: undefined;
  AstrologerLogin: undefined;
  OTPVerification: {
    phone: string;
    role: 'user' | 'astrologer';
  };
  TermsAndPrivacy: undefined;

  // Privacy: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="UserLogin"
      screenOptions={{headerShown: false}}>
      <Stack.Screen
        name="UserLogin"
        component={UserLoginScreen}
      />

      <Stack.Screen
        name="AstrologerLogin"
        component={AstrologerLoginScreen}
      />

      <Stack.Screen
        name="OTPVerification"
        component={OTPVerificationScreen}
        options={{headerShown: false, title: 'Verify OTP'}}
      />
      <Stack.Screen
        name="TermsAndPrivacy"
        component={TermsScreen}
        options={{headerShown: false}}
      />

      {/* <Stack.Screen
        name="Privacy"
        component={PrivacyScreen}
        options={{headerShown: false}}
      /> */}
    


    </Stack.Navigator>
  );
}