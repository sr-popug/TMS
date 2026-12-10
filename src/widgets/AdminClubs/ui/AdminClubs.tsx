'use client';

import { addClub, getClubs } from '@/entities/club';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Loader2, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { ClubWithCount } from '../types';
import ClubRow from './ClubRow';

export default function AdminClubs({ tournamentId }: { tournamentId: string }) {
  const [clubs, setClubs] = useState<ClubWithCount[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [coach, setCoach] = useState('');
  const [city, setCity] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    getClubs(tournamentId)
      .then(data => setClubs(data as ClubWithCount[]))
      .catch(error =>
        toast.error(
          error instanceof Error ? error.message : 'Не удалось загрузить команды',
        ),
      )
      .finally(() => setLoading(false));
  }, [tournamentId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    if (!title.trim()) return toast.error('Введите название команды');

    setSaving(true);
    try {
      await addClub({
        title: title.trim(),
        coach: coach.trim() || null,
        city: city.trim() || null,
        tournamentId,
      });
      setTitle('');
      setCoach('');
      setCity('');
      load();
      toast.success('Команда добавлена');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Ошибка');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center py-12'>
        <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
      </div>
    );
  }

  return (
    <div className='space-y-4'>
      <div className='border rounded-lg p-4 space-y-3'>
        <p className='text-sm font-medium'>Добавить команду</p>

        <div className='flex flex-wrap gap-2'>
          <Input
            value={title}
            onChange={event => setTitle(event.target.value)}
            placeholder='Название команды'
            className='max-w-52'
            disabled={saving}
          />
          <Input
            value={coach}
            onChange={event => setCoach(event.target.value)}
            placeholder='Тренер'
            className='max-w-44'
            disabled={saving}
          />
          <Input
            value={city}
            onChange={event => setCity(event.target.value)}
            placeholder='Город'
            className='max-w-40'
            disabled={saving}
          />
          <Button
            type='button'
            onClick={handleAdd}
            disabled={saving || !title.trim()}
          >
            {saving ? (
              <Loader2 className='h-4 w-4 mr-1 animate-spin' />
            ) : (
              <Plus className='h-4 w-4 mr-1' />
            )}
            Добавить
          </Button>
        </div>
      </div>

      {clubs.length ? (
        clubs.map(club => (
          <ClubRow key={club.id} club={club} onChanged={load} />
        ))
      ) : (
        <p className='text-sm text-muted-foreground'>Команд пока нет</p>
      )}
    </div>
  );
}
