import React from 'react';
import LoginForm from '../components/LoginForm';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList} from '../../../app/navigation/AuthNavigator';

type Props = NativeStackScreenProps<
  AuthStackParamList,
  'AstrologerLogin'
>;

export default function AstrologerLoginScreen({navigation}: Props) {
  return (
    <LoginForm
      role="astrologer"
      onSwitchRole={() => navigation.navigate('UserLogin')}
      onGetOTP={(phone, role) =>
        navigation.navigate('OTPVerification', {phone, role})
      }
    />
  );
}