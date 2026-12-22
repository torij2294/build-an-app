import { Ready } from "@/lib/observe-safe";
import { IssuesScreen } from "@/screens/issues/issues-screen";
export default function Route() {
  return (
    <>
      <IssuesScreen />
      <Ready />
    </>
  );
}
