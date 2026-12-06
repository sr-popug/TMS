import { getTimeRows } from '../api/getTimeRows';

export default async function TimeRowData({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const timeRows = await getTimeRows(tournamentId);

  if (!timeRows.length) {
    return <p className='mb-5 text-ghost'>Расписание не найдено</p>;
  }

  return (
    <div className='mb-5'>
      {timeRows.map(row => (
        <div
          key={row.id}
          className='flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 border-b border-ghost/40 py-2'
        >
          <span className='w-28 shrink-0 text-muted-foreground'>
            {row.date.toLocaleDateString('ru-RU')}
          </span>
          <span className='w-32 shrink-0 font-medium'>{row.timeline}</span>
          <span>{row.event}</span>
        </div>
      ))}
    </div>
  );
}
