'use client';
import type { Tournament } from '@/shared/lib/prisma/client';
import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

interface Props {
  isAdmin?: boolean;
  tournament: Tournament;
}

const getLinks = (id: string, isAdmin: boolean) => {
  const prefix = isAdmin ? '/admin' : '';
  const links = [
    {
      title: 'Основная информация',
      href: `${prefix}/tournaments/${id}`,
    },
    {
      title: 'Расписание',
      href: `${prefix}/tournaments/${id}/timeline`,
    },
    {
      title: 'Участники',
      href: `${prefix}/tournaments/${id}/fighters`,
    },
    {
      title: 'Сетки',
      href: `${prefix}/tournaments/${id}/grids`,
    },
    {
      title: 'Поединки',
      href: `${prefix}/tournaments/${id}/matches`,
    },
  ];
  if (isAdmin) {
    links.push({
      title: 'Категории',
      href: `/admin/tournaments/${id}/categories`,
    });
    links.push({
      title: 'Команды',
      href: `/admin/tournaments/${id}/teams`,
    });
    links.push({
      title: 'Документы',
      href: `/admin/tournaments/${id}/documents`,
    });
  }
  return links;
};

export default function TournamentHeader({ isAdmin, tournament }: Props) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = getLinks(tournament.id, isAdmin || false);

  return (
    <header className='border-b mb-3 border-ghost pb-3'>
      {/* На мобильных меню сворачивается */}
      <button
        type='button'
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        className='md:hidden flex w-full items-center justify-between py-1 text-sm font-medium'
      >
        Меню турнира
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <ul
        className={`${
          open ? 'grid' : 'hidden'
        } md:flex grid-cols-2 gap-2 mt-2 md:mt-0 md:justify-between md:gap-3`}
      >
        {links.map(el => {
          const isCurrent = path === el.href;
          return (
            <li key={el.title} className={isCurrent ? 'text-primary-custom' : ''}>
              <Link
                href={el.href}
                onClick={() => setOpen(false)}
                className='block px-2 py-1.5 rounded-md hover:bg-muted md:px-0 md:py-0 md:hover:bg-transparent'
              >
                {el.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </header>
  );
}
