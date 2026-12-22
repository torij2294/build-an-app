import { Ready } from "@/lib/observe-safe";
import { PhotoLightboxScreen } from "@/screens/lightbox/photo-lightbox-screen";
export default function Route() {
  return (
    <>
      <PhotoLightboxScreen />
      <Ready />
    </>
  );
}
