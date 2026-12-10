'use client';

import { SPORTS } from '@/shared/config/sports';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

interface Props {
  initialQuery?: string;
  initialSport?: string;
}

export default function TournamentFilters({
  initialQuery = '',
  initialSport = 'all',
}: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [sport, setSport] = useState(initialSport || 'all');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  const apply = (nextQuery: string, nextSport: string) => {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set('q', nextQuery.trim());
    if (nextSport !== 'all') params.set('sport', nextSport);

    const search = params.toString();
    startTransition(() => {
      router.push(search ? `${pathname}?${search}` : pathname);
    });
  };

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        apply(query, sport);
      }}
      className='flex flex-wrap items-center gap-2 mb-5'
    >
      <Input
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder='Поиск турнира по названию или городу...'
        className='max-w-sm flex-1 min-w-48'
      />

      <select
        aria-label='Вид спорта'
        value={sport}
        onChange={event => {
          setSport(event.target.value);
          apply(query, event.target.value);
        }}
        className='h-9 rounded-md border bg-background px-2 text-sm'
      >
        <option value='all'>Все виды спорта</option>
        {SPORTS.map(item => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>

      <Button type='submit' variant='outline' disabled={isPending}>
        Найти
      </Button>

      {(query || sport !== 'all') && (
        <Button
          type='button'
          variant='ghost'
          disabled={isPending}
          onClick={() => {
            setQuery('');
            setSport('all');
            apply('', 'all');
          }}
        >
          Сбросить
        </Button>
      )}
    </form>
  );
}
