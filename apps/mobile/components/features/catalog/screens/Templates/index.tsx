import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { CatalogTemplate } from '@/apis/services/catalog/types';
import {
  useApplyCatalogTemplateMutation,
  useGetCatalogTemplatesQuery,
} from '@/apis/services/catalog';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  ChipGroup,
  EmptyState,
  Icon,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDuration } from '@/utils/format';
import showSuccessMsg from '@/utils/showSuccessMsg';
import CheckRow from '../../components/CheckRow';
import { PRICING_TYPE_LABEL } from '../../constants';
import styles from './styles';

/** New services of a template: everything that does not exist yet. */
const defaultSelection = (template: CatalogTemplate) =>
  template.categories.flatMap((category) =>
    category.services.filter((service) => !service.isExisting).map((service) => service.key)
  );

/**
 * `/catalog/templates`: starter services per clinic type. They are created
 * disabled and without prices; the clinic then prices and enables them.
 */
export default function Templates() {
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useGetCatalogTemplatesQuery();
  const [applyTemplate, { isLoading: isApplying }] = useApplyCatalogTemplateMutation();
  const [chosenKey, setChosenKey] = useState<string>();
  const [selection, setSelection] = useState<Record<string, string[]>>({});

  const templates = useMemo(() => data ?? [], [data]);
  const template = templates.find((item) => item.key === chosenKey) ?? templates[0];
  const selected = template ? (selection[template.key] ?? defaultSelection(template)) : [];
  const selectable = template ? defaultSelection(template) : [];

  const setSelected = (keys: string[]) => {
    if (template) setSelection((current) => ({ ...current, [template.key]: keys }));
  };

  const toggle = (key: string) =>
    setSelected(
      selected.includes(key) ? selected.filter((item) => item !== key) : [...selected, key]
    );

  const apply = async () => {
    if (!template || !selected.length) return;
    try {
      const result = await applyTemplate({
        templateKey: template.key,
        serviceKeys: selected,
      }).unwrap();
      showSuccessMsg({
        msg: t('CATALOG_TEMPLATE_APPLIED', {
          services: result.services,
          categories: result.categories,
        }),
      });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        isEmpty={!templates.length}
        empty={<EmptyState icon="layers" title="CATALOG_NO_TEMPLATES" />}
        loading={<ListSkeleton rows={5} variant="row" hasAvatar={false} />}
      >
        {!!template && (
          <View style={styles.content}>
            <View style={styles.notice}>
              <Icon name="info" size={18} color="info" />
              <Text variant="sm" color="info" style={styles.noticeText}>
                CATALOG_TEMPLATES_HINT
              </Text>
            </View>

            <View style={styles.chips}>
              <ChipGroup
                options={templates.map((item) => ({
                  value: item.key,
                  label: item.label,
                  autoTranslate: false,
                }))}
                value={template.key}
                onChange={setChosenKey}
              />
            </View>

            {!!template.description && (
              <Text variant="sm" color="body" autoTranslate={false}>
                {template.description}
              </Text>
            )}

            <View style={styles.selectionRow}>
              <Text variant="sm" color="caption" autoTranslate={false}>
                {t('CATALOG_SELECTED_COUNT', { count: selected.length })}
              </Text>
              <Button
                variant="link"
                size="sm"
                title={
                  selected.length === selectable.length
                    ? 'CATALOG_CLEAR_SELECTION'
                    : 'CATALOG_SELECT_ALL'
                }
                onPress={() => setSelected(selected.length === selectable.length ? [] : selectable)}
              />
            </View>

            {template.categories.map((category) => (
              <SectionCard key={category.name}>
                <Text variant="lg" autoTranslate={false}>
                  {category.name}
                </Text>
                {category.services.map((service) => (
                  <CheckRow
                    key={service.key}
                    label={service.name}
                    description={[
                      t(PRICING_TYPE_LABEL[service.pricingType]),
                      service.unitLabel,
                      formatDuration(service.durationMin),
                      service.isExisting ? t('CATALOG_TEMPLATE_EXISTS') : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    checked={!service.isExisting && selected.includes(service.key)}
                    disabled={service.isExisting}
                    onPress={() => toggle(service.key)}
                  />
                ))}
              </SectionCard>
            ))}

            <Button
              title="CATALOG_ADD_SELECTED"
              suffix={
                <Text variant="md" color="onAction" autoTranslate={false}>
                  {`(${selected.length})`}
                </Text>
              }
              onPress={() => apply()}
              isLoading={isApplying}
              disabled={!selected.length}
            />
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
