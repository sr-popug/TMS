'use client';

import type { Discipline } from '@/shared/lib/prisma/client';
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
import { Plus, X } from 'lucide-react';
import { useState } from 'react';

interface Props {
  disciplines: Discipline[];
  disabled?: boolean;
  onAdd: (name: string) => void;
  onDelete: (id: string) => void;
}

export default function DisciplineManager({
  disciplines,
  disabled,
  onAdd,
  onDelete,
}: Props) {
  const [name, setName] = useState('');

  const handleAdd = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setName('');
  };

  return (
    <div className='border rounded-lg p-4 space-y-3'>
      <p className='text-sm font-medium'>Дисциплины</p>

      <div className='flex flex-wrap gap-2'>
        {disciplines.length ? (
          disciplines.map(discipline => (
            <span
              key={discipline.id}
              className='flex items-center gap-1 rounded-full border px-3 py-1 text-sm'
            >
              {discipline.name}

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    type='button'
                    aria-label={`Удалить ${discipline.name}`}
                    disabled={disabled}
                    className='text-muted-foreground hover:text-destructive disabled:opacity-50'
                  >
                    <X className='h-3 w-3' />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Удалить дисциплину «{discipline.name}»?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Вместе с ней удалятся её категории, сетки, бойцы и
                      результаты поединков. Действие необратимо.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Отмена</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onDelete(discipline.id)}>
                      Удалить
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </span>
          ))
        ) : (
          <span className='text-sm text-muted-foreground'>
            Не добавлены — категории создаются как раньше
          </span>
        )}
      </div>

      <div className='flex gap-2'>
        <Input
          value={name}
          onChange={event => setName(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault();
              handleAdd();
            }
          }}
          placeholder='Название дисциплины (например, «Традиционный»)'
          className='max-w-80'
          disabled={disabled}
        />
        <Button
          type='button'
          variant='outline'
          onClick={handleAdd}
          disabled={disabled || !name.trim()}
        >
          <Plus className='h-4 w-4 mr-1' /> Добавить
        </Button>
      </div>
    </div>
  );
}
