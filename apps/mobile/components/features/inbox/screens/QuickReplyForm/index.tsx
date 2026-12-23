import { Image, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useGetQuickReplyQuery } from '@/apis/services/inbox';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  EmptyState,
  FormInput,
  Icon,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import useQuickReplyForm from '../../hooks/useQuickReplyForm';
import styles from './styles';

/** Add a quick reply (`/inbox/quick-replies/new`) or edit one (`/inbox/quick-replies/[id]`). */
export default function QuickReplyForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { can } = useSession();
  const isEdit = !!id;
  const query = useGetQuickReplyQuery(id ?? '', { skip: !isEdit || !can('quick_replies') });
  const { control, submit, isSubmitting, previewUri, pickImage, removeImage } = useQuickReplyForm({
    quickReply: query.data,
  });

  if (!can('quick_replies')) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState icon="lock" title="INBOX_NO_ACCESS" description="NO_PERMISSIONS_DESCRIPTION" />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={isEdit && query.isLoading}
        isError={isEdit && query.isError}
        onRetry={query.refetch}
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
      >
        <SectionCard>
          <View style={styles.fields}>
            <FormInput
              control={control}
              name="title"
              label="INBOX_QUICK_REPLY_TITLE"
              placeholder="INBOX_QUICK_REPLY_TITLE_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
              maxLength={80}
            />
            <FormInput
              control={control}
              name="content"
              label="INBOX_QUICK_REPLY_CONTENT"
              placeholder="INBOX_QUICK_REPLY_CONTENT_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
              multiline
              inputStyle={styles.multiline}
            />
            <FormInput
              control={control}
              name="category"
              label="INBOX_QUICK_REPLY_CATEGORY"
              placeholder="INBOX_QUICK_REPLY_CATEGORY_PLACEHOLDER"
              isOptional
              maxLength={40}
            />
          </View>
        </SectionCard>

        <SectionCard title="INBOX_QUICK_REPLY_IMAGE" subtitle="INBOX_QUICK_REPLY_IMAGE_HINT">
          <View style={styles.imageSection}>
            {!!previewUri && (
              <Image source={{ uri: previewUri }} style={styles.image} resizeMode="cover" />
            )}
            <View style={styles.imageActions}>
              <View style={styles.imageAction}>
                <Button
                  title={previewUri ? 'INBOX_CHANGE_IMAGE' : 'INBOX_ADD_IMAGE'}
                  variant="outlined"
                  size="sm"
                  isFullWidth
                  prefix={<Icon name="image" size={16} color="primary" />}
                  onPress={() => void pickImage()}
                />
              </View>
              {!!previewUri && (
                <View style={styles.imageAction}>
                  <Button
                    title="INBOX_REMOVE_IMAGE"
                    variant="ghost"
                    size="sm"
                    isFullWidth
                    onPress={removeImage}
                  />
                </View>
              )}
            </View>
            {!previewUri && (
              <Text variant="xsm" color="caption">
                INBOX_NO_IMAGE
              </Text>
            )}
          </View>
        </SectionCard>

        <Button
          title={isEdit ? 'SAVE_CHANGES' : 'INBOX_ADD_QUICK_REPLY'}
          onPress={() => submit()}
          isLoading={isSubmitting}
        />
      </QueryState>
    </ScreenWrapper>
  );
}
