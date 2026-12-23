import { PlaceholderToken } from '@/apis/services/whatsapp/types';

export interface TokenChipsProps {
  tokens: PlaceholderToken[];
  onInsert: (token: string) => void;
}
