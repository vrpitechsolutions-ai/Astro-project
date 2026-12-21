import React from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet } from 'react-native';
import { AuthScreen } from '../features/auth/AuthScreen';
import { AstrologerNavigator } from '../features/astrologer/AstrologerNavigator';
import { UserNavigator } from '../features/user/UserNavigator';
import { SessionProvider, useSession } from '../session/SessionProvider';
import { COLORS } from '../theme/colors';

function AppContent() {
  const { status, principal, signIn, signOut } = useSession();

  if (status === 'loading') {
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator color={COLORS.gold} />
      </SafeAreaView>
    );
  }

  if (status !== 'authenticated' || !principal) {
    return <AuthScreen onAuthenticated={signIn} />;
  }

  if (principal.role === 'ASTROLOGER') {
    return <AstrologerNavigator onLogout={signOut} />;
  }

  return <UserNavigator onLogout={signOut} />;
}

export default function App() {
  return (
    <SessionProvider>
      <AppContent />
    </SessionProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
