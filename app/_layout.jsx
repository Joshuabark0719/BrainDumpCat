import { useFonts } from "expo-font";
import { Stack } from "expo-router";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    'Nunito': require("../assets/fonts/Nunito-Regular.ttf"),
    'Nunito-SemiBold': require("../assets/fonts/Nunito-SemiBold.ttf"),
    'Inter': require("../assets/fonts/Inter-Regular.ttf"),
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="zen-mode" />
      <Stack.Screen name="archive" />
    </Stack>
  );
}