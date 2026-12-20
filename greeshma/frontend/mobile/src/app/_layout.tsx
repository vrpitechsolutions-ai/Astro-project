import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0f0b29' },
        headerTintColor: '#f5b731',
        contentStyle: { backgroundColor: '#0f0b29' },
      }}
    />
  );
}
