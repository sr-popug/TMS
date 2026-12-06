'use client';

import { login } from '@/shared/lib/auth/actions';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { useActionState } from 'react';

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, { error: '' });

  return (
    <section className='max-w-sm mx-auto mt-20 space-y-4'>
      <h1 className='text-2xl font-bold'>Вход в админ-панель</h1>

      <form action={formAction} className='space-y-3'>
        <Input
          type='password'
          name='password'
          placeholder='Пароль'
          autoComplete='current-password'
          autoFocus
          required
          disabled={pending}
        />

        {state?.error && <p className='text-sm text-red-600'>{state.error}</p>}

        <Button type='submit' className='w-full' disabled={pending}>
          {pending ? 'Вход...' : 'Войти'}
        </Button>
      </form>
    </section>
  );
}
