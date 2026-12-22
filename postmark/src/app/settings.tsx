import { Ready } from "@/lib/observe-safe";
import { SettingsScreen } from "@/screens/settings/settings-screen";
export default function Route() {
  return (
    <>
      <SettingsScreen />
      <Ready />
    </>
  );
}
