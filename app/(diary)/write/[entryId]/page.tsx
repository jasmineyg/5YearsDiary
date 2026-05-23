import { EntryEditor } from "@/components/entry-editor";

export default function EditEntryPage({
  params
}: {
  params: { entryId: string };
}) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">编辑日记</h2>
      <EntryEditor entryId={params.entryId} />
    </section>
  );
}
