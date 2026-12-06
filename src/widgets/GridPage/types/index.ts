import type { MatchWithRelations } from '@/entities/match';

export type GridMatch = MatchWithRelations;
export type GridFighter = NonNullable<MatchWithRelations['fighter1']>;
