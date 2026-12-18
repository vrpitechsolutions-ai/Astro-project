import React from 'react';
import LoginForm from '../components/LoginForm';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList} from '../../../app/navigation/AuthNavigator';

type Props = NativeStackScreenProps<
  AuthStackParamList,
  'UserLogin'
>;

export default function UserLoginScreen({navigation}: Props) {
  return (
    <LoginForm
      role="user"
      onSwitchRole={() => navigation.navigate('AstrologerLogin')}
      onGetOTP={(phone, role) =>
        navigation.navigate('OTPVerification', {phone, role})
      }
    />
  );
}