import { useFonts } from "expo-font";
import { Stack } from "expo-router";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    'Poppins-Light': require("../assets/fonts/Poppins-Light.ttf"),
    'Poppins-Regular': require("../assets/fonts/Poppins-Regular.ttf"),
    'Poppins-Medium': require("../assets/fonts/Poppins-Medium.ttf"),
    'Poppins-SemiBold': require("../assets/fonts/Poppins-SemiBold.ttf"),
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