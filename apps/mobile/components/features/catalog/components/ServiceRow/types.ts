import { Service } from '@/apis/@types/catalog';

export interface ServiceRowProps {
  service: Service;
  onPress: () => void;
  onMore: () => void;
}
