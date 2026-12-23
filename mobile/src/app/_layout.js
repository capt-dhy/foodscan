import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/AuthContext';
import { COLORS } from '../constants/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" backgroundColor={COLORS.white} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.background },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen
            name="scan"
            options={{
              animation: 'fade',
              contentStyle: { backgroundColor: COLORS.cameraBg },
            }}
          />
          <Stack.Screen
            name="barcode-scan"
            options={{
              animation: 'fade',
              contentStyle: { backgroundColor: COLORS.cameraBg },
            }}
          />
          <Stack.Screen name="recognition-result" />
          <Stack.Screen name="nutrition-details" />
          <Stack.Screen name="meals" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="feedback" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="recipe-results" />
          <Stack.Screen name="recipe-details" />
          <Stack.Screen name="cooking" />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
