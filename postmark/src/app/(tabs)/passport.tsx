import { Ready } from "@/lib/observe-safe";
import { PassportScreen } from "@/screens/passport/passport-screen";
export default function Route() {
  return (
    <>
      <PassportScreen />
      <Ready />
    </>
  );
}
