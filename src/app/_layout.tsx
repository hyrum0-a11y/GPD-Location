import { router } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { Pressable, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../components/ui';

/** Header button that opens the definitions page at the right section. */
function HelpButton({ topic }: { topic: 'satellites' | 'towers' }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/guide', params: { topic } })}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="What do these mean?"
    >
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.primary }}>? Help</Text>
    </Pressable>
  );
}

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
        <Stack.Screen name="satellites" options={{ title: 'Satellites', headerRight: () => <HelpButton topic="satellites" /> }} />
        <Stack.Screen name="towers" options={{ title: 'Cell towers', headerRight: () => <HelpButton topic="towers" /> }} />
        <Stack.Screen name="guide" options={{ title: 'How to read it' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
    </>
  );
}
