import { Service } from '@/apis/services/catalog/types';

export interface ServiceRowProps {
  service: Service;
  onPress: () => void;
  onMore: () => void;
}
