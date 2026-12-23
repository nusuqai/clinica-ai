import { Package } from '@/apis/services/catalog/types';

export interface PackageRowProps {
  pkg: Package;
  onPress: () => void;
  onMore: () => void;
}
