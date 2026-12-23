import { Category } from '@/apis/@types/catalog';

export interface CategoryRowProps {
  category: Category;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onMore: () => void;
}
