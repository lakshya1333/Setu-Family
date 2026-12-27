"use client";
import { ItemList, type View } from "@/components/item-list";
import { WaitingBridge } from "@/components/waiting-bridge";
import { MotionConfig } from "motion/react";
import { PageTitle } from "@/components/ui";
import { useItems } from "@/lib/use-items";

const open = (i: { status: string }) => i.status === "open";
const views: View[] = [
  { id: "reply", label: "Needs your reply", empty: "No questions are waiting for you.", match: (i) => open(i) && i.type === "question" && !i.mine },
  { id: "promises", label: "Promises", empty: "No open promises.", match: (i) => open(i) && i.type === "promise" },
  { id: "dates", label: "Important dates", empty: "No upcoming dates saved.", match: (i) => open(i) && i.type === "date" },
  { id: "tasks", label: "Pending tasks", empty: "No pending tasks.", match: (i) => open(i) && (i.type === "request" || (i.type === "question" && !!i.mine)) },
  { id: "updates", label: "Updates", empty: "No family updates saved.", match: (i) => open(i) && i.type === "info" },
  { id: "resolved", label: "Resolved", empty: "Nothing resolved yet.", match: (i) => !open(i) },
];

export default function InboxPage() {
  const state = useItems();
  const waiting = state.items?.filter(views[0].match).length ?? 0;
  const title = !state.items?.length ? "Your family inbox" : waiting === 0 ? "No questions are waiting on you." : waiting === 1 ? "One question is waiting for you." : `${waiting} questions are waiting for you.`;
  return (
    <>
      <PageTitle title={title}>What your family asked, promised and needs, with the original message beside each one.</PageTitle>
      {state.items && (
        <MotionConfig reducedMotion="user">
          <WaitingBridge items={state.items} onPatch={state.patch} />
        </MotionConfig>
      )}
      <ItemList views={views} state={state} />
    </>
  );
}
