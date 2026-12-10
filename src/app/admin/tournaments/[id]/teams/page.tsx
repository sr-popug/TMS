import { AdminClubs } from '@/widgets/AdminClubs';

export default async function TeamsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <article>
      <h2 className='font-bold text-xl mb-2'>Команды</h2>
      <p className='mb-3 text-sm text-muted-foreground'>
        Команды, тренеры и города турнира. Команды создаются здесь и выбираются
        у участников.
      </p>
      <AdminClubs tournamentId={id} />
    </article>
  );
}
