export interface CategoryLike {
  age: string;
  weight: string;
  gender?: 'male' | 'female' | null;
}

/**
 * Подбирает весовую категорию для возраста и веса бойца.
 * Вес категории трактуется как верхняя граница; "120.2+" — открытая.
 * Категории без пола подходят всем, с полом — только своему полу.
 */
export function findCategory<T extends CategoryLike>(
  categories: T[],
  age: string,
  weight: number,
  gender: 'male' | 'female' | null = null,
): T | null {
  const catsInAge = categories
    .filter(
      category =>
        category.age === age &&
        (category.gender == null || category.gender === gender),
    )
    .sort((a, b) => parseFloat(a.weight) - parseFloat(b.weight));

  const absolute = catsInAge.find(category =>
    category.weight.includes('+'),
  );
  if (absolute && parseFloat(absolute.weight) < weight) return absolute;

  return catsInAge.find(category => weight <= parseFloat(category.weight)) ?? null;
}
