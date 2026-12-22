import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: "none" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Globe" }} />
      <Tabs.Screen name="issues" options={{ title: "Issues" }} />
      <Tabs.Screen name="passport" options={{ title: "Passport" }} />
    </Tabs>
  );
}
