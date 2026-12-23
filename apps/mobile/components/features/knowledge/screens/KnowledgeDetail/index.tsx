import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { t } from 'i18next';
import { useGetKnowledgeDocQuery } from '@/apis/services/knowledge';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Badge,
  EmptyState,
  QueryState,
  Skeleton,
  SkeletonText,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import { formatDate } from '@/utils/format';
import MarkdownView from '../../components/MarkdownView';
import styles from './styles';

/** Read-only knowledge document: title, summary, content. */
export default function KnowledgeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useSession();
  const canView = can('agent');
  const {
    data: doc,
    isLoading,
    isError,
    refetch,
  } = useGetKnowledgeDocQuery(id, {
    skip: !canView || !id,
  });

  if (!canView) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="shieldCheck"
          title="NO_PERMISSIONS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <Stack.Screen options={{ title: doc?.title }} />
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={
          <View style={styles.content}>
            <Skeleton height={28} width="70%" />
            <SkeletonText lines={2} />
            <Skeleton height={240} radius={20} />
          </View>
        }
      >
        {!!doc && (
          <View style={styles.content}>
            <View style={styles.titleBlock}>
              <Text variant="H3" autoTranslate={false}>
                {doc.title}
              </Text>
              <View style={styles.metaRow}>
                <Badge
                  label={doc.isActive ? 'KB_STATUS_ACTIVE' : 'KB_STATUS_INACTIVE'}
                  tone={doc.isActive ? 'success' : 'neutral'}
                />
                <Text variant="xsm" color="caption" autoTranslate={false}>
                  {`${t('KB_LAST_UPDATED')}: ${formatDate(doc.updatedAt)}`}
                </Text>
              </View>
            </View>

            {!!doc.summary && (
              <SectionCard title="KB_SUMMARY">
                <Text variant="md" color="body" autoTranslate={false}>
                  {doc.summary}
                </Text>
              </SectionCard>
            )}

            <SectionCard title="KB_CONTENT">
              {doc.content.trim() ? (
                <MarkdownView content={doc.content} />
              ) : (
                <EmptyState isCompact icon="fileText" title="KB_NO_CONTENT" />
              )}
            </SectionCard>
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
