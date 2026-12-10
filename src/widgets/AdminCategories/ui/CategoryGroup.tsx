'use client';

import { Button } from '@/shared/ui/button';
import { ChevronRight, Plus } from 'lucide-react';
import { Dispatch, SetStateAction, useState } from 'react';
import { emptyAgeCategory } from '../lib/categories';
import { AgeCategory } from '../types';
import CategoryElement from './CategoryElement';

interface Props {
  title: string;
  hint?: string;
  categories: AgeCategory[];
  setCategories: Dispatch<SetStateAction<AgeCategory[]>>;
}

export default function CategoryGroup({
  title,
  hint,
  categories,
  setCategories,
}: Props) {
  const [open, setOpen] = useState(true);

  return (
    <section className='border rounded-lg'>
      <div className='flex flex-wrap items-center gap-2 p-4'>
        <button
          type='button'
          onClick={() => setOpen(value => !value)}
          className='flex items-center gap-2 font-medium flex-1 text-left min-w-40'
        >
          <ChevronRight
            className={`h-4 w-4 transition-transform ${open ? 'rotate-90' : ''}`}
          />
          {title}
          <span className='text-xs text-muted-foreground font-normal'>
            ({categories.length})
          </span>
        </button>
      </div>

      {open && (
        <div className='px-4 pb-4 space-y-3'>
          {hint && <p className='text-xs text-muted-foreground'>{hint}</p>}

          {categories.map(category => (
            <CategoryElement
              key={category.id}
              categories={categories}
              setCategories={setCategories}
              category={category}
            />
          ))}

          <Button
            type='button'
            variant='outline'
            className='w-full'
            onClick={() => setCategories(prev => [...prev, emptyAgeCategory()])}
          >
            <Plus className='h-4 w-4 mr-2' /> Добавить возрастную категорию
          </Button>
        </div>
      )}
    </section>
  );
}
