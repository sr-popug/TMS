import { Tournament } from '../lib/prisma/client';
import getDate from '../lib/scripts/getDate';

export default function FormattedDate({
  tournament,
}: {
  tournament: Tournament;
}) {
  const { startDate, endDate } = tournament;

  // Однодневный турнир: не показываем диапазон "3 - 3 декабря".
  const isSameDay =
    !!endDate && startDate.toDateString() === endDate.toDateString();
  if (isSameDay) {
    return <span className='text-nowrap'>{getDate(startDate)}</span>;
  }

  const isSameMonth =
    !!endDate &&
    startDate.getMonth() === endDate.getMonth() &&
    startDate.getFullYear() === endDate.getFullYear();

  if (!endDate) {
    return <span className='text-nowrap'>{getDate(startDate)}</span>;
  }

  if (isSameMonth) {
    return (
      <span className='text-nowrap'>
        {startDate.getDate()} - {getDate(endDate)}
      </span>
    );
  }

  return (
    <span className='text-nowrap'>
      {getDate(startDate)} - {getDate(endDate)}
    </span>
  );
}
