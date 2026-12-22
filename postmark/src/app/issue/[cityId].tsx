import { Ready } from "@/lib/observe-safe";
import { IssueReaderScreen } from "@/screens/issue/issue-reader-screen";
export default function Route() {
  return (
    <>
      <IssueReaderScreen />
      <Ready />
    </>
  );
}
