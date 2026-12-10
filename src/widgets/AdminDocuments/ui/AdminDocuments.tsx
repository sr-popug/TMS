'use client';

import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useState } from 'react';

export default function AdminDocuments({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const [open, setOpen] = useState(false);
  const [judge, setJudge] = useState('');
  const [secretary, setSecretary] = useState('');

  const handleDownload = () => {
    const params = new URLSearchParams();
    if (judge.trim()) params.set('judge', judge.trim());
    if (secretary.trim()) params.set('secretary', secretary.trim());

    const search = params.toString();
    window.location.href = `/api/tournaments/${tournamentId}/documents/export${
      search ? `?${search}` : ''
    }`;
    setOpen(false);
  };

  return (
    <div className='border rounded-xl p-4 bg-card space-y-3 max-w-xl'>
      <div className='flex items-center gap-2 font-medium'>
        <FileSpreadsheet className='h-4 w-4' />
        Документы турнира
      </div>

      <p className='text-sm text-muted-foreground'>
        Excel-выгрузка в структуре шаблона: итоговая таблица, протоколы
        категорий и поединки.
      </p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button className='inline-flex items-center gap-2'>
            <Download className='h-4 w-4' /> Скачать Excel
          </Button>
        </DialogTrigger>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>Официальные лица</DialogTitle>
          </DialogHeader>

          <div className='space-y-3'>
            <div className='space-y-1'>
              <label className='text-sm font-medium' htmlFor='judge'>
                Главный судья
              </label>
              <Input
                id='judge'
                value={judge}
                onChange={event => setJudge(event.target.value)}
                placeholder='Фамилия И.О.'
              />
            </div>

            <div className='space-y-1'>
              <label className='text-sm font-medium' htmlFor='secretary'>
                Главный секретарь
              </label>
              <Input
                id='secretary'
                value={secretary}
                onChange={event => setSecretary(event.target.value)}
                placeholder='Фамилия И.О.'
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleDownload}>Скачать</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
