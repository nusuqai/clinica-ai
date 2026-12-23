import { KnowledgeDocListItem } from '@/apis/services/knowledge/types';

export interface KnowledgeDocRowProps {
  doc: KnowledgeDocListItem;
  onPress: () => void;
}
