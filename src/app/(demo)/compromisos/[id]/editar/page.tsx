import { CommitmentEditor } from "@/components/finance/commitment-editor";
export default async function EditCommitmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CommitmentEditor id={id} />;
}
