'use client';

import { changeCategories, getCategories } from '@/entities/category';
import {
  addDiscipline,
  deleteDiscipline,
  getDisciplines,
} from '@/entities/discipline';
import { getSport, SPORTS } from '@/shared/config/sports';
import type { Category, Discipline } from '@/shared/lib/prisma/client';
import { useLoadingStore } from '@/shared/model';
import { MiniLoader } from '@/shared/ui';
import { Button } from '@/shared/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import {
  Dispatch,
  SetStateAction,
  useEffect,
  useState,
} from 'react';
import { toast } from 'sonner';
import {
  emptyAgeCategory,
  groupByAge,
  isEmptyAgeCategory,
  isPartialAgeCategory,
  NONE_DISCIPLINE,
  presetToAgeCategories,
} from '../lib/categories';
import { AgeCategory } from '../types';
import CategoryGroup from './CategoryGroup';
import DisciplineManager from './DisciplineManager';

export default function AdminCategories({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const { hideLoading, showLoading } = useLoadingStore();
  const [isLoading, setIsLoading] = useState(true);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [groups, setGroups] = useState<Record<string, AgeCategory[]>>({});
  const [preset, setPreset] = useState('custom');

  useEffect(() => {
    let ignore = false;

    Promise.all([getDisciplines(tournamentId), getCategories(tournamentId)])
      .then(([disciplineList, categoryList]) => {
        if (ignore) return;

        setDisciplines(disciplineList);

        const raw: Record<string, Category[]> = {
          [NONE_DISCIPLINE]: [],
        };
        for (const discipline of disciplineList) raw[discipline.id] = [];

        for (const category of categoryList) {
          const key = category.disciplineId ?? NONE_DISCIPLINE;
          (raw[key] ??= []).push(category);
        }

        const next: Record<string, AgeCategory[]> = {};
        for (const key of Object.keys(raw)) {
          next[key] = raw[key].length ? groupByAge(raw[key]) : [];
        }

        if (!disciplineList.length) {
          next[NONE_DISCIPLINE] = next[NONE_DISCIPLINE].length
            ? next[NONE_DISCIPLINE]
            : [emptyAgeCategory()];
        }

        setGroups(next);
      })
      .catch(error => {
        if (!ignore) {
          toast.error(
            error instanceof Error ? error.message : 'Ошибка загрузки',
          );
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [tournamentId]);

  const setGroup = (key: string, updater: SetStateAction<AgeCategory[]>) => {
    setGroups(prev => {
      const current = prev[key] ?? [];
      const next =
        typeof updater === 'function' ? updater(current) : updater;
      return { ...prev, [key]: next };
    });
  };

  const makeGroupSetter =
    (key: string): Dispatch<SetStateAction<AgeCategory[]>> =>
    updater =>
      setGroup(key, updater);

  const applySportPreset = async (value: string) => {
    setPreset(value);
    if (value === 'custom') return;

    const sport = getSport(value);
    if (!sport) return;

    try {
      const nextDisciplines = [...disciplines];
      const nextGroups = { ...groups };

      for (const presetItem of sport.presets) {
        if (presetItem.disciplineName) {
          const disciplineName = presetItem.disciplineName;

          let discipline = nextDisciplines.find(
            item => item.name === disciplineName,
          );

          if (!discipline) {
            discipline = await addDiscipline(disciplineName, tournamentId);
            nextDisciplines.push(discipline);
          }

          nextGroups[discipline.id] = presetToAgeCategories(presetItem);
        } else {
          nextGroups[NONE_DISCIPLINE] = presetToAgeCategories(presetItem);
        }
      }

      setDisciplines(
        nextDisciplines.sort((a, b) => a.name.localeCompare(b.name)),
      );
      setGroups(nextGroups);
      toast.success(`Пресет «${sport.name}» применён`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Не удалось применить',
      );
    }
  };

  const handleAddDiscipline = async (name: string) => {
    try {
      const discipline = await addDiscipline(name, tournamentId);
      setDisciplines(prev =>
        [...prev, discipline].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setGroups(prev => ({
        ...prev,
        [discipline.id]: [emptyAgeCategory()],
      }));
      toast.success('Дисциплина добавлена');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Не удалось добавить',
      );
    }
  };

  const handleDeleteDiscipline = async (id: string) => {
    try {
      await deleteDiscipline(id);
      setDisciplines(prev => prev.filter(item => item.id !== id));
      setGroups(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      toast.success('Дисциплина удалена');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Не удалось удалить',
      );
    }
  };

  const handleSubmit = () => {
    const entries = Object.entries(groups);

    const hasInvalid = entries.some(([, ages]) =>
      ages.some(isPartialAgeCategory),
    );
    if (hasInvalid) {
      toast.error('Заполните все поля');
      return;
    }

    showLoading();

    const resultCategories = entries.flatMap(([key, ages]) =>
      ages
        .filter(category => !isEmptyAgeCategory(category))
        .flatMap(category =>
          category.weights.map(weight => ({
            id: weight.id,
            age: category.age,
            weight: weight.weight,
            gender: category.gender,
            tournamentId,
            disciplineId: key === NONE_DISCIPLINE ? null : key,
          })),
        ),
    );

    changeCategories(resultCategories)
      .then(() => {
        hideLoading();
        toast.success('Категории сохранены');
      })
      .catch(error => {
        hideLoading();
        toast.error(
          error instanceof Error ? error.message : 'Не удалось сохранить',
        );
      });
  };

  if (isLoading) {
    return <MiniLoader />;
  }

  const hasDisciplines = disciplines.length > 0;
  const noneGroup = groups[NONE_DISCIPLINE] ?? [];
  const showNoneGroup =
    !hasDisciplines ||
    noneGroup.some(category => !isEmptyAgeCategory(category));

  return (
    <div className='space-y-4'>
      <div className='flex items-center gap-2'>
        <span className='text-sm text-muted-foreground'>Пресет:</span>
        <Select value={preset} onValueChange={applySportPreset}>
          <SelectTrigger className='w-52'>
            <SelectValue placeholder='Пресет' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='custom'>Свой</SelectItem>
            {SPORTS.map(sport => (
              <SelectItem key={sport.id} value={sport.id}>
                {sport.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DisciplineManager
        disciplines={disciplines}
        onAdd={handleAddDiscipline}
        onDelete={handleDeleteDiscipline}
      />

      {showNoneGroup && (
        <CategoryGroup
          title={hasDisciplines ? 'Без дисциплины' : 'Категории'}
          hint={
            hasDisciplines
              ? 'Категории, не привязанные к дисциплине.'
              : undefined
          }
          categories={noneGroup}
          setCategories={makeGroupSetter(NONE_DISCIPLINE)}
        />
      )}

      {disciplines.map(discipline => (
        <CategoryGroup
          key={discipline.id}
          title={discipline.name}
          hint='Свои возрастные и весовые категории этой дисциплины.'
          categories={groups[discipline.id] ?? []}
          setCategories={makeGroupSetter(discipline.id)}
        />
      ))}

      <Button type='button' onClick={handleSubmit} className='w-full'>
        Сохранить категории
      </Button>
    </div>
  );
}
