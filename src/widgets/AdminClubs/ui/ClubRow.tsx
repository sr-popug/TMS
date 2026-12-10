'use client';

import { changeClub, deleteClub } from '@/entities/club';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/shared/ui/alert-dialog';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Check, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { ClubWithCount } from '../types';

export default function ClubRow({ club, onChanged }: {
  club: ClubWithCount;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(club.title);
  const [coach, setCoach] = useState(club.coach ?? '');
  const [city, setCity] = useState(club.city ?? '');
  const [saving, setSaving] = useState(false);

  const cancel = () => {
    setTitle(club.title);
    setCoach(club.coach ?? '');
    setCity(club.city ?? '');
    setEditing(false);
  };

  const handleSave = async () => {
    if (!title.trim()) return toast.error('Введите название команды');

    setSaving(true);
    try {
      await changeClub({
        id: club.id,
        title: title.trim(),
        coach: coach.trim() || null,
        city: city.trim() || null,
        tournamentId: club.tournamentId,
      });
      toast.success('Команда обновлена');
      setEditing(false);
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Ошибка');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteClub(club.id);
      toast.success('Команда удалена');
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Ошибка');
    }
  };

  return (
    <div className='border rounded-lg p-3 flex flex-wrap items-center gap-3'>
      {editing ? (
        <>
          <Input
            value={title}
            onChange={event => setTitle(event.target.value)}
            placeholder='Название'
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

          <div className='flex gap-1 ml-auto'>
            <Button size='sm' onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <Check className='h-4 w-4' />
              )}
              Сохранить
            </Button>
            <Button
              size='sm'
              variant='ghost'
              onClick={cancel}
              disabled={saving}
              aria-label='Отменить'
            >
              <X className='h-4 w-4' />
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className='min-w-0'>
            <p className='font-medium'>{club.title}</p>
            <p className='text-xs text-muted-foreground'>
              {club.city || 'город не указан'} · тренер:{' '}
              {club.coach || 'не указан'} · бойцов:{' '}
              {club._count?.fighters ?? 0}
            </p>
          </div>

          <div className='flex gap-1 ml-auto'>
            <Button
              size='sm'
              variant='ghost'
              onClick={() => setEditing(true)}
              aria-label='Изменить команду'
            >
              <Pencil className='h-4 w-4' />
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size='sm'
                  variant='ghost'
                  className='text-destructive hover:text-destructive'
                  aria-label='Удалить команду'
                >
                  <Trash2 className='h-4 w-4' />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Удалить команду «{club.title}»?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    Бойцы останутся, но их команда станет пустой.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Отмена</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>
                    Удалить
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </>
      )}
    </div>
  );
}
