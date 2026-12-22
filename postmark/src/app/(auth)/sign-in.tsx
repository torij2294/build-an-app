import { Ready } from "@/lib/observe-safe";
import { SignInScreen } from "@/screens/auth/sign-in-screen";
export default function Route() {
  return (
    <>
      <SignInScreen />
      <Ready />
    </>
  );
}
