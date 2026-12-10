import type { TournamentFilters } from '../api/getAllTournaments';

export interface TournamentTableProps {
  type: 'next' | 'prev';
  isAdmin: boolean;
  filters?: TournamentFilters;
}
