import { Offer } from '@/apis/services/catalog/types';

export interface OfferRowProps {
  offer: Offer;
  onPress: () => void;
  onMore: () => void;
}
