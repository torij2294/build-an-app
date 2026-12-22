import { Ready } from "@/lib/observe-safe";
import { EditIssueScreen } from "@/screens/edit-issue/edit-issue-screen";
export default function Route() {
  return (
    <>
      <EditIssueScreen />
      <Ready />
    </>
  );
}
