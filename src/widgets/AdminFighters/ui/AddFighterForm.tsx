'use client';
import { findCategory } from '@/entities/category/lib/findCategory';
import { addFighter } from '@/entities/fighter';
import {
  getActualAge,
  getAgeGroup,
  getAgeValue,
} from '@/entities/fighter/lib/age';
import { detectGenderBySurname } from '@/entities/fighter/lib/detectGender';
import type { AgeMode } from '@/shared/config/sports';
import type { Category, Club, Discipline } from '@/shared/lib/prisma/client';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Loader2 } from 'lucide-react';
import { ChangeEvent, KeyboardEvent, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

interface Props {
  tournamentId: string;
  clubs: Club[];
  categories: (Category & { label: string })[];
  disciplines: Discipline[];
  ageMode: AgeMode;
  tournamentDate: Date;
  onSuccess: () => void;
}

type FormValues = {
  name: string;
  club: string;
  birthday: string;
  weight: string;
  age: string;
};

export default function AddFighterForm({
  tournamentId,
  clubs,
  categories,
  disciplines,
  ageMode,
  tournamentDate,
  onSuccess,
}: Props) {
  const [adding, setAdding] = useState(false);
  // Дисциплины, которые боец НЕ выбирает. По умолчанию выбраны все.
  const [excludedDisciplines, setExcludedDisciplines] = useState<Set<string>>(
    new Set(),
  );
  const [gender, setGender] = useState<'male' | 'female' | ''>('');
  // Если пол выбрали руками, автоопределение по фамилии его не перезаписывает.
  const [genderTouched, setGenderTouched] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const birthdayRef = useRef<HTMLInputElement>(null);
  const weightRef = useRef<HTMLInputElement>(null);

  const ageOptions = [...new Set(categories.map(c => c.age))].sort();

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      name: '',
      club: '',
      birthday: '',
      weight: '',
      age: '',
    },
  });

  const age = watch('age');
  const weight = watch('weight');

  const numericWeight = parseFloat(weight);
  const hasValidWeight =
    weight.trim() !== '' && !isNaN(numericWeight) && numericWeight > 0;

  const selectedDisciplines = disciplines.filter(
    discipline => !excludedDisciplines.has(discipline.id),
  );

  // По одной цели на дисциплину (или одна общая, если дисциплин нет).
  const targets = (() => {
    if (!age || !hasValidWeight) return [];

    const genderValue = gender || null;

    if (!disciplines.length) {
      const category = findCategory(
        categories,
        age,
        numericWeight,
        genderValue,
      );
      return category ? [{ key: 'none', title: null, category }] : [];
    }

    return selectedDisciplines.map(discipline => ({
      key: discipline.id,
      title: discipline.name,
      category: findCategory(
        categories.filter(c => c.disciplineId === discipline.id),
        age,
        numericWeight,
        genderValue,
      ),
    }));
  })();

  type FocusField = 'name' | 'birthday' | 'weight';

  const focusField = (field: FocusField) => {
    const refs = {
      name: nameRef,
      birthday: birthdayRef,
      weight: weightRef,
    };

    setTimeout(() => {
      refs[field]?.current?.focus();
    }, 0);
  };

  const formatBirthday = (value: string): string => {
    // 1. Очищаем от всего, кроме цифр и точек
    let clean = value.replace(/[^0-9.]/g, '');

    // 2. Разбиваем по точкам, чтобы контролировать сегменты
    const parts = clean.split('.');

    // Ограничиваем количество сегментов (ДД . ММ . ГГГГ -> максимум 3 части)
    if (parts.length > 3) {
      clean = parts.slice(0, 3).join('.');
    }

    // 3. Магия автоподстановки и разрешения ручного ввода точек:
    const digits = clean.replace(/\D/g, '').slice(0, 8);
    let result = '';

    if (digits.length > 0) {
      result += digits.slice(0, 2);
    }
    // Ставим точку, если ввели больше 2 цифр ИЛИ если пользователь сам поставил точку после первых цифр
    if (digits.length > 2 || (parts[0]?.length === 2 && value.endsWith('.'))) {
      result += '.' + digits.slice(2, 4);
    }
    // То же самое для года
    if (digits.length > 4 || (parts[1]?.length === 2 && value.endsWith('.'))) {
      result += '.' + digits.slice(4, 8);
    }

    return result;
  };

  const parseBirthday = (value: string): Date | null => {
    const parts = value.split('.');
    if (parts.length !== 3) return null;
    const day = parseInt(parts[0]);
    const month = parseInt(parts[1]) - 1;
    const year = parseInt(parts[2]);
    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
    const date = new Date(year, month, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month ||
      date.getDate() !== day
    )
      return null;
    return date;
  };

  const handleBirthdayChange = (
    value: string,
    onChangeField: (v: string) => void,
  ) => {
    const formatted = formatBirthday(value);
    onChangeField(formatted);

    const parsed = parseBirthday(formatted);
    if (parsed) {
      // В ММА и панкратионе возраст считается по году рождения,
      // но в открытую группу (18+) не пускаем до фактического возраста.
      const { age, actualAge } = getAgeValue(
        parsed,
        ageMode,
        tournamentDate,
      );
      const group = getAgeGroup(age, ageOptions, actualAge);
      if (group) {
        setValue('age', group, { shouldValidate: true });
      }
    }
  };

  const onKeyDown = (
    e: KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    field: FocusField,
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const fields: FocusField[] = ['name', 'birthday', 'weight'];
      const idx = fields.indexOf(field);
      if (idx < fields.length - 1) {
        focusField(fields[idx + 1]);
      } else {
        handleSubmit(onSubmit)();
      }
    }
  };

  const onSubmit = async (data: FormValues) => {
    if (!data.name.trim()) return toast.error('Введите имя бойца');
    if (!data.club) return toast.error('Выберите команду');
    if (!data.age) return toast.error('Выберите возрастную группу');
    if (!gender && categories.some(category => category.gender))
      return toast.error('Выберите пол');

    const parsedWeight = Number(data.weight);
    if (!data.weight.trim() || isNaN(parsedWeight) || parsedWeight <= 0)
      return toast.error('Введите корректный вес');

    if (disciplines.length && !selectedDisciplines.length)
      return toast.error('Выберите хотя бы одну дисциплину');

    if (!targets.length) return toast.error('Нет подходящей категории');

    const missing = targets.filter(target => !target.category);
    if (missing.length) {
      return toast.error(
        `Нет подходящей категории: ${missing
          .map(target => target.title ?? 'общая')
          .join(', ')}`,
      );
    }

    const parsedBirthday = parseBirthday(data.birthday);
    if (!parsedBirthday) return toast.error('Введите корректную дату рождения');

    // В видах спорта с возрастом по году рождения нельзя попасть в открытую
    // группу (18+), фактически не достигнув её: только 18-20 / 18-19.
    if (ageMode === 'birth-year' && data.age.endsWith('+')) {
      const minAge = parseInt(data.age, 10);
      const actualAge = getActualAge(parsedBirthday, tournamentDate);

      if (!Number.isNaN(minAge) && actualAge < minAge) {
        return toast.error(`Бойцу ещё нет ${minAge} лет`, {
          description:
            'Выберите младшую возрастную группу (например, 18-20 или 18-19).',
        });
      }
    }

    setAdding(true);
    try {
      const clubId = Number(data.club);

      // Регистрируем бойца в каждой выбранной дисциплине
      for (const target of targets) {
        if (!target.category) continue;
        await addFighter({
          name: data.name.trim(),
          clubId,
          weight: parsedWeight,
          categoryId: target.category.id,
          tournamentId,
          order: 0,
          birthday: parsedBirthday,
          gender: gender || null,
        });
      }

      toast.success(`${data.name} добавлен`);
      reset();
      setExcludedDisciplines(new Set());
      setGender('');
      setGenderTouched(false);
      onSuccess();
      focusField('name');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Ошибка при добавлении';
      toast.error(message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className='p-4 border rounded-lg space-y-3 bg-card text-card-foreground'
    >
      <h3 className='font-medium text-sm text-muted-foreground'>
        Быстрое добавление бойца
      </h3>

      {disciplines.length > 0 && (
        <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
          <span className='text-xs font-medium text-muted-foreground'>
            Дисциплины бойца:
          </span>
          {disciplines.map(discipline => (
            <label
              key={discipline.id}
              className='flex items-center gap-1.5 text-sm select-none'
            >
              <input
                type='checkbox'
                className='h-4 w-4'
                checked={!excludedDisciplines.has(discipline.id)}
                disabled={adding}
                onChange={event =>
                  setExcludedDisciplines(prev => {
                    const next = new Set(prev);
                    if (event.target.checked) next.delete(discipline.id);
                    else next.add(discipline.id);
                    return next;
                  })
                }
              />
              {discipline.name}
            </label>
          ))}
        </div>
      )}
      <div className='flex gap-3 flex-wrap items-end'>
        <div className='flex flex-col gap-1'>
          <label className='text-xs font-medium text-muted-foreground'>
            ФИО
          </label>
          <Controller
            name='name'
            control={control}
            rules={{ required: 'Введите имя бойца' }}
            render={({ field }) => (
              <Input
                {...field}
                ref={nameRef}
                placeholder='ФИО'
                onKeyDown={e => onKeyDown(e, 'name')}
                onChange={event => {
                  field.onChange(event);
                  if (!genderTouched) {
                    setGender(detectGenderBySurname(event.target.value) ?? '');
                  }
                }}
                className='w-56'
                disabled={adding}
              />
            )}
          />
        </div>

        <div className='flex flex-col gap-1'>
          <label className='text-xs font-medium text-muted-foreground'>
            Команда
          </label>
          <Controller
            name='club'
            control={control}
            rules={{ required: 'Выберите команду' }}
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={adding}
              >
                <SelectTrigger className='h-9 w-48 text-foreground bg-background'>
                  <SelectValue placeholder='Команда' />
                </SelectTrigger>
                <SelectContent>
                  {clubs.map(clubItem => (
                    <SelectItem key={clubItem.id} value={String(clubItem.id)}>
                      {clubItem.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {clubs.length === 0 && (
            <p className='text-xs text-muted-foreground'>
              Добавьте команду на вкладке «Команды»
            </p>
          )}
        </div>

        <div className='flex flex-col gap-1'>
          <label className='text-xs font-medium text-muted-foreground'>
            Дата рождения
          </label>
          <Controller
            name='birthday'
            control={control}
            rules={{ required: 'Введите дату рождения' }}
            render={({ field }) => (
              <Input
                {...field}
                ref={birthdayRef}
                placeholder='ДД.ММ.ГГГГ'
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  handleBirthdayChange(e.target.value, field.onChange)
                }
                onKeyDown={e => onKeyDown(e, 'birthday')}
                className='w-28'
                disabled={adding}
                maxLength={10}
              />
            )}
          />
        </div>

        <div className='flex flex-col gap-1'>
          <label className='text-xs font-medium text-muted-foreground'>
            Пол
          </label>
          <Select
            value={gender}
            onValueChange={value => {
              setGender(value as 'male' | 'female');
              setGenderTouched(true);
            }}
            disabled={adding}
          >
            <SelectTrigger className='h-9 w-24 text-foreground bg-background'>
              <SelectValue placeholder='Пол' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='male'>М</SelectItem>
              <SelectItem value='female'>Ж</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className='flex flex-col gap-1'>
          <label className='text-xs font-medium text-muted-foreground'>
            Возраст
          </label>
          <Controller
            name='age'
            control={control}
            rules={{ required: 'Выберите возрастную группу' }}
            render={({ field }) => (
              <Select
                name={field.name}
                value={field.value}
                onValueChange={value => {
                  field.onChange(value);
                  // После выбора группы автоматически переводим фокус на инпут веса
                  focusField('weight');
                }}
                disabled={adding}
              >
                <SelectTrigger className='h-9 w-28 text-foreground bg-background'>
                  <SelectValue placeholder='Группа' />
                </SelectTrigger>
                <SelectContent>
                  {ageOptions.map(option => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {/* ВЕС */}
        <div className='flex flex-col gap-1'>
          <label className='text-xs font-medium text-muted-foreground'>
            Вес (кг)
          </label>
          <Controller
            name='weight'
            control={control}
            rules={{ required: 'Введите вес' }}
            render={({ field }) => (
              <Input
                {...field}
                ref={weightRef}
                placeholder='70.5'
                onKeyDown={e => onKeyDown(e, 'weight')}
                className='w-20'
                disabled={adding}
              />
            )}
          />
        </div>

        {targets.length > 0 && (
          <div className='flex flex-wrap gap-2'>
            {targets.map(target => (
              <div
                key={target.key}
                className='h-9 flex items-center px-3 bg-muted text-muted-foreground rounded-md text-xs font-medium border border-dashed max-w-xs truncate'
              >
                {target.title && (
                  <span className='mr-1 text-foreground'>{target.title}:</span>
                )}
                {target.category
                  ? target.category.label ||
                    `${target.category.age} / ${target.category.weight} кг`
                  : 'нет категории'}
              </div>
            ))}
          </div>
        )}

        <Button
          type='submit'
          disabled={adding || isSubmitting}
          className='ml-auto'
        >
          {adding ? <Loader2 className='h-4 w-4 animate-spin' /> : 'Добавить'}
        </Button>
      </div>
    </form>
  );
}
