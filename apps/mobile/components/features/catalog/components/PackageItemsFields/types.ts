import { Control, UseFieldArrayReturn } from 'react-hook-form';
import { SelectionItem } from '@/components/shared/ui/DropDown/types';
import { PackageFormValues, PackageItemValues } from '../../hooks/usePackageForm';

export interface PackageItemsFieldsProps {
  control: Control<PackageFormValues>;
  items: UseFieldArrayReturn<PackageFormValues, 'items'>;
  values: PackageItemValues[];
  categoryOptions: SelectionItem[];
  serviceOptions: SelectionItem[];
  isLoadingServices: boolean;
}
