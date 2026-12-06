'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className='w-full h-full flex flex-col gap-4 items-center justify-center'>
      <h1 className='text-2xl font-bold text-red-600 mt-20'>ОШИБКА</h1>
      <p className='text-muted-foreground max-w-md text-center'>
        {error.message || 'Что-то пошло не так'}
      </p>
      <button
        onClick={reset}
        className='px-4 py-2 rounded-md border border-ghost hover:bg-muted transition-colors'
      >
        Попробовать снова
      </button>
    </div>
  );
}
