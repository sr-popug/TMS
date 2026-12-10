export interface WeightCategory {
  id: string;
  weight: string;
}

export type CategoryGender = 'male' | 'female' | null;

export interface AgeCategory {
  id: string;
  age: string;
  gender: CategoryGender;
  weights: { id: string; weight: string }[];
}
