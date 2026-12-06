'use server';

import { prisma } from '@/shared/config';
import { requireAdmin } from '@/shared/lib/auth/session';

export const deleteCategory = async (id: string) => {
  await requireAdmin();
  try {
    const data = await prisma.category.delete({
      where: {
        id,
      },
    });
    return data;
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось удалить категорию');
  }
};
