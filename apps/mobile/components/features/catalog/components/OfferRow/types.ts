import { Offer } from '@/apis/@types/catalog';

export interface OfferRowProps {
  offer: Offer;
  onPress: () => void;
  onMore: () => void;
}
