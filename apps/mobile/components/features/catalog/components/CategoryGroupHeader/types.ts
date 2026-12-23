export interface CategoryGroupHeaderProps {
  name: string;
  count: number;
  isActive: boolean;
  isCollapsed: boolean;
  onToggle: () => void;
}
