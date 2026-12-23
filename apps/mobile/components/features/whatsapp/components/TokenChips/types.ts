import { PlaceholderToken } from '@/apis/@types/whatsapp';

export interface TokenChipsProps {
  tokens: PlaceholderToken[];
  onInsert: (token: string) => void;
}
