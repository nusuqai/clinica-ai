import Input from '@/components/shared/ui/Input';
import Icon from '@/components/shared/ui/Icon';
import { InputSize } from '@/components/shared/ui/Input/types';
import { SearchBarProps } from './types';

/** Debounced search field used above lists. */
export default function SearchBar({
  onSearch,
  placeholder = 'SEARCH',
  defaultValue,
}: SearchBarProps) {
  return (
    <Input
      isSearch
      size={InputSize.lg}
      placeholder={placeholder}
      defaultValue={defaultValue}
      onChange={onSearch}
      returnKeyType="search"
      prefix={<Icon name="search" size={18} color="caption" />}
    />
  );
}
