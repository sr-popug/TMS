import { AdminDocuments } from '@/widgets/AdminDocuments';

export default async function DocumentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <article>
      <h2 className='font-bold text-xl mb-2'>Документы</h2>
      <AdminDocuments tournamentId={id} />
    </article>
  );
}
