export type GameCategory = 'all' | 'values' | 'cyber' | 'logic' | 'literature' | 'history' | 'stem';

export interface GameItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: GameCategory;
  categoryName: string;
  iconType: 'building' | 'brain' | 'compass' | 'book' | 'atom' | 'shield' | 'rocket';
  badge?: string;
  status: 'active' | 'upcoming';
  difficulty: 'Oson' | 'O‘rtacha' | 'Murakkab';
  duration: string;
  playersCount: number;
  rating: number;
  tags: string[];
  learningOutcomes: string[];
}
