import { logout } from '@/shared/lib/auth/actions';
import { isAdmin } from '@/shared/lib/auth/session';
import { redirect } from 'next/navigation';
import { IsAdminProvider } from '../providers';

// Админка работает с БД и cookie сессии — никакого статического
// пререндера при сборке (иначе build требует живое подключение к БД).
export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (!(await isAdmin())) {
    redirect('/login');
  }

  return (
    <IsAdminProvider>
      <div className='flex justify-end mb-2'>
        <form action={logout}>
          <button
            type='submit'
            className='text-sm text-muted-foreground hover:text-foreground underline transition-colors'
          >
            Выйти
          </button>
        </form>
      </div>
      {children}
    </IsAdminProvider>
  );
}
