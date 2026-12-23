import { DateString, ID } from './common';
import { PaginationParams } from './general';

/** Knowledge base document the AI assistant answers from. Managed by the platform team. */
export interface KnowledgeDocListItem {
  id: ID;
  slug: string;
  title: string;
  summary: string | null;
  isActive: boolean;
  updatedAt: DateString;
}

export interface KnowledgeDoc extends KnowledgeDocListItem {
  /** Markdown. */
  content: string;
}

export interface GetKnowledgeDocsParams extends PaginationParams {
  search?: string;
  isActive?: boolean;
}
