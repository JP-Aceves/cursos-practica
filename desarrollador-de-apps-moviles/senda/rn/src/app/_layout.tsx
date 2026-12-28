import { Stack } from 'expo-router';

export default function Raiz() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: '#ffffff' } }}>
      <Stack.Screen name="index" options={{ title: 'Rutas' }} />
      <Stack.Screen name="ruta/[id]" options={{ title: 'Ficha' }} />
    </Stack>
  );
}
