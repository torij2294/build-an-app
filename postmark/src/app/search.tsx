import { Ready } from "@/lib/observe-safe";
import { SearchScreen } from "@/screens/search/search-screen";
export default function Route() {
  return (
    <>
      <SearchScreen />
      <Ready />
    </>
  );
}
