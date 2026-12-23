import { Category } from '@/apis/services/catalog/types';

export interface CategoryRowProps {
  category: Category;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onMore: () => void;
}
