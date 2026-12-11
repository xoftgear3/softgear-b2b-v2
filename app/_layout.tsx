import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { StoreProvider } from '@/context/store';
import { DEFAULT_FX } from '@/lib/pricing';

export default function RootLayout() {
  useFrameworkReady();

  return (
    <StoreProvider initialFx={DEFAULT_FX}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="+not-found" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="designer" />
        <Stack.Screen name="checkout" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="corporate-uniform" />
      </Stack>
      <StatusBar style="auto" />
    </StoreProvider>
  );
}
