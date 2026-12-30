import { Stack } from 'expo-router';
import { LanguageProvider } from '../languages';

export default function RootLayout() {
  return (
    <LanguageProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#FFF9EC' },
        }}
      />
    </LanguageProvider>
  );
}
