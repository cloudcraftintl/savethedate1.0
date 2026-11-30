import { listInsights } from "@/lib/db";
import { PageHeader } from "../page-header";
import { CreateForm } from "./create-form";

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ insight?: string }> }) {
  const { insight } = await searchParams;
  const insights = listInsights().map(({ id, kind, title, content }) => ({ id, kind, title, content }));
  return (
    <>
      <PageHeader
        title="Create"
        description="Pick a format, choose the insights to build on and say what you want to get across. Drafts are saved to your content library."
      />
      <CreateForm insights={insights} preselected={insight ? [insight] : []} />
    </>
  );
}
