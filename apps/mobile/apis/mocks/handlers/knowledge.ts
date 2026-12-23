/** Dummy-data routes for the knowledge feature. TEMPORARY — see apis/mocks/router.ts. */
import { PaginatedResponse } from '@/apis/@types/general';
import { KnowledgeDoc, KnowledgeDocListItem } from '@/apis/services/knowledge/types';
import { KNOWLEDGE_DOCS } from '../data/knowledge';
import { MockRoute, mockError } from '../router';
import { matchesSearch, paginate } from '../utils';

const toListItem = ({ content: _content, ...item }: KnowledgeDoc): KnowledgeDocListItem => item;

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/knowledge',
    handler: ({ query }): PaginatedResponse<KnowledgeDocListItem> => {
      const isActive =
        query.isActive === 'true' ? true : query.isActive === 'false' ? false : undefined;
      const items = KNOWLEDGE_DOCS.filter(
        (d) =>
          (isActive === undefined || d.isActive === isActive) &&
          matchesSearch(query.search, d.title, d.summary, d.slug, d.content)
      )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(toListItem);
      return paginate(items, query);
    },
  },
  {
    method: 'GET',
    path: '/knowledge/:id',
    handler: ({ params }): KnowledgeDoc => {
      const found = KNOWLEDGE_DOCS.find((d) => d.id === params.id || d.slug === params.id);
      if (!found) throw mockError(404, 'المستند غير موجود');
      return found;
    },
  },
];

export default routes;
