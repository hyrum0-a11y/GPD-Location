import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../components/ui';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'GPD Location', headerShown: false }} />
        <Stack.Screen name="satellites" options={{ title: 'Satellites' }} />
        <Stack.Screen name="towers" options={{ title: 'Cell towers' }} />
      </Stack>
    </>
  );
}
