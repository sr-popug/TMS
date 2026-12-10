export interface CategoryLabelLike {
  age: string;
  weight: string;
  gender?: 'male' | 'female' | null;
}

export function formatCategory(category: CategoryLabelLike): string {
  const gender =
    category.gender === 'male'
      ? 'М'
      : category.gender === 'female'
        ? 'Ж'
        : null;

  return `${category.age} / ${category.weight} кг${gender ? ` · ${gender}` : ''}`;
}
