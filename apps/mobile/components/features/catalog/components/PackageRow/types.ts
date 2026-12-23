import { Package } from '@/apis/@types/catalog';

export interface PackageRowProps {
  pkg: Package;
  onPress: () => void;
  onMore: () => void;
}
