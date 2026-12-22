import { Ready } from "@/lib/observe-safe";
import { GlobeScreen } from "@/screens/globe/globe-screen";
export default function Route() {
  return (
    <>
      <GlobeScreen />
      <Ready />
    </>
  );
}
