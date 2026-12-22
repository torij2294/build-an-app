import { Ready } from "@/lib/observe-safe";
import { CheckInScreen } from "@/screens/check-in/check-in-screen";
export default function Route() {
  return (
    <>
      <CheckInScreen />
      <Ready />
    </>
  );
}
