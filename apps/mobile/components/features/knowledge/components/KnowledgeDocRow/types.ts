import { KnowledgeDocListItem } from '@/apis/@types/knowledge';

export interface KnowledgeDocRowProps {
  doc: KnowledgeDocListItem;
  onPress: () => void;
}
