import Link from 'next/link';

export default function NotFound() {
  return (
    <div className='flex flex-col items-center justify-center gap-4 py-24'>
      <h1 className='text-3xl font-bold'>404</h1>
      <p className='text-muted-foreground'>Страница не найдена</p>
      <Link
        href='/admin'
        className='px-4 py-2 rounded-md border border-ghost hover:bg-muted transition-colors'
      >
        На главную
      </Link>
    </div>
  );
}
