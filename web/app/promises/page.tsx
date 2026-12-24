"use client";
import { ItemList, type View } from "@/components/item-list";
import { PageTitle } from "@/components/ui";
import { useItems } from "@/lib/use-items";

const views: View[] = [
  { id: "mine", label: "Yours", empty: "You have no open promises.", match: (i) => i.type === "promise" && i.status === "open" && !!i.mine },
  { id: "family", label: "Family's", empty: "No open promises from family.", match: (i) => i.type === "promise" && i.status === "open" && !i.mine },
  { id: "closed", label: "Done or cancelled", empty: "Nothing closed yet.", match: (i) => i.type === "promise" && i.status !== "open" },
];

export default function PromisesPage() {
  const state = useItems();
  return (
    <>
      <PageTitle title="Promises">A promise stays open until you say it is done, moved or cancelled.</PageTitle>
      <ItemList views={views} state={state} />
    </>
  );
}
