import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ReportPeriodDays, ReportsOverview } from '@/apis/services/reports/types';
import { useGetReportsOverviewQuery } from '@/apis/services/reports';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  ChipGroup,
  ChipOption,
  EmptyState,
  Icon,
  ListSkeleton,
  QueryState,
  Skeleton,
  StatCard,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import useSession from '@/hooks/useSession';
import { formatMoney, formatNumber } from '@/utils/format';
import AiUnitsSummary from '../../components/AiUnitsSummary';
import BarRow from '../../components/BarRow';
import MetricTile, { metricGridStyle } from '../../components/MetricTile';
import styles from './styles';

const PERIOD_OPTIONS: ChipOption<`${ReportPeriodDays}`>[] = [
  { value: '7', label: 'REPORTS_PERIOD_7' },
  { value: '30', label: 'REPORTS_PERIOD_30' },
  { value: '90', label: 'REPORTS_PERIOD_90' },
];

const percent = (value: number) => `${formatNumber(Math.round(value * 10) / 10)}%`;

function ReportsSkeleton() {
  return (
    <Fragment>
      <View style={styles.grid}>
        {[0, 1, 2, 3].map((key) => (
          <StatCard key={key} label="" icon="chartColumn" />
        ))}
      </View>
      <SectionCard>
        <Skeleton height={120} />
      </SectionCard>
      <ListSkeleton rows={3} variant="row" hasAvatar={false} />
    </Fragment>
  );
}

function ReportsContent({ data }: { data: ReportsOverview }) {
  const { totals, catalog, userDistribution } = data;
  const statusTotal = data.appointmentStatus.reduce((sum, row) => sum + row.count, 0);
  const usersTotal = userDistribution.patients + userDistribution.doctors + userDistribution.admins;
  const maxServiceVisits = Math.max(0, ...catalog.topServices.map((row) => row.visits));
  const maxPackageCount = Math.max(0, ...catalog.packages.map((row) => row.count));
  const maxOfferUses = Math.max(0, ...catalog.offers.map((row) => row.uses));
  const maxWorkload = Math.max(0, ...data.doctorWorkloads.map((row) => row.appointments));

  return (
    <Fragment>
      <View style={styles.grid}>
        <StatCard label="STAT_TOTAL_USERS" value={formatNumber(totals.users)} icon="users" />
        <StatCard
          label="STAT_DOCTORS"
          value={formatNumber(totals.doctors)}
          icon="stethoscope"
          tone="info"
        />
        <StatCard
          label="STAT_TOTAL_APPOINTMENTS"
          value={formatNumber(totals.appointments)}
          icon="calendarDays"
        />
        <StatCard
          label="STAT_CONVERSATIONS"
          value={formatNumber(totals.conversations)}
          icon="messageSquare"
          tone="info"
        />
      </View>

      <SectionCard title="REPORTS_APPOINTMENT_STATUS">
        {statusTotal === 0 ? (
          <EmptyState isCompact icon="calendarDays" title="REPORTS_NO_APPOINTMENTS" />
        ) : (
          <View style={styles.stack}>
            {data.appointmentStatus.map((row) => (
              <BarRow
                key={row.status}
                label={APPOINTMENT_STATUS_META[row.status].label}
                tone={APPOINTMENT_STATUS_META[row.status].tone}
                value={row.count}
                max={statusTotal}
                valueText={`${formatNumber(row.count)} · ${percent((row.count / statusTotal) * 100)}`}
              />
            ))}
            <View style={metricGridStyle}>
              <MetricTile
                label="REPORTS_CANCEL_RATE"
                value={percent(data.cancelRate)}
                valueColor="danger"
              />
              <MetricTile
                label="REPORTS_COMPLETION_RATE"
                value={percent(data.completionRate)}
                valueColor="success"
              />
            </View>
          </View>
        )}
      </SectionCard>

      <SectionCard title="REPORTS_USER_DISTRIBUTION">
        <View style={styles.stack}>
          <BarRow
            label="REPORTS_USERS_PATIENTS"
            value={userDistribution.patients}
            max={usersTotal}
          />
          <BarRow
            label="REPORTS_USERS_DOCTORS"
            value={userDistribution.doctors}
            max={usersTotal}
            tone="info"
          />
          <BarRow
            label="REPORTS_USERS_ADMINS"
            value={userDistribution.admins}
            max={usersTotal}
            tone="neutral"
          />
        </View>
      </SectionCard>

      <SectionCard title="REPORTS_CATALOG" subtitle="REPORTS_CATALOG_SUBTITLE">
        <View style={metricGridStyle}>
          <MetricTile
            label="REPORTS_SERVICE_REVENUE"
            value={formatMoney(catalog.serviceRevenue)}
            caption={`${formatNumber(catalog.serviceVisits)} ${t('REPORTS_VISITS')}`}
            isWide
          />
          <MetricTile
            label="REPORTS_PACKAGES_SOLD"
            value={formatNumber(catalog.packagesSold)}
            caption={`${formatMoney(catalog.packagesRevenue)} · ${formatNumber(catalog.unpaidPackages)} ${t('REPORTS_UNPAID')}`}
            isWide
          />
          <MetricTile label="REPORTS_CONSUMED_UNITS" value={formatNumber(catalog.consumedUnits)} />
          <MetricTile
            label="REPORTS_CONSUMED_SESSIONS"
            value={formatNumber(catalog.consumedSessions)}
          />
          <MetricTile
            label="REPORTS_UNITS_BEYOND_BALANCE"
            value={formatNumber(catalog.unitsBeyondBalance)}
            valueColor={catalog.unitsBeyondBalance > 0 ? 'warning' : 'heading'}
            isWide
          />
        </View>
      </SectionCard>

      <SectionCard title="REPORTS_TOP_SERVICES">
        {catalog.topServices.length ? (
          <View style={styles.stack}>
            {catalog.topServices.map((row) => (
              <BarRow
                key={row.serviceId}
                label={row.name}
                autoTranslate={false}
                value={row.visits}
                max={maxServiceVisits}
                valueText={formatMoney(row.revenue)}
                caption={`${formatNumber(row.visits)} ${t('REPORTS_VISITS')}`}
              />
            ))}
          </View>
        ) : (
          <EmptyState isCompact icon="sparkles" title="REPORTS_NO_SERVICES" />
        )}
      </SectionCard>

      <SectionCard title="REPORTS_PACKAGES_LIST">
        {catalog.packages.length ? (
          <View style={styles.stack}>
            {catalog.packages.map((row) => (
              <BarRow
                key={row.packageId}
                label={row.name}
                autoTranslate={false}
                value={row.count}
                max={maxPackageCount}
                valueText={formatMoney(row.revenue)}
                caption={`${formatNumber(row.count)} ${t('REPORTS_SOLD')}`}
                tone="info"
              />
            ))}
          </View>
        ) : (
          <EmptyState isCompact icon="package" title="REPORTS_NO_PACKAGES" />
        )}
      </SectionCard>

      <SectionCard title="REPORTS_OFFER_USAGE">
        {catalog.offers.length ? (
          <View style={styles.stack}>
            {catalog.offers.map((row) => (
              <BarRow
                key={row.offerId}
                label={row.name}
                autoTranslate={false}
                value={row.uses}
                max={maxOfferUses}
                valueText={formatMoney(row.discountTotal)}
                caption={`${formatNumber(row.uses)} ${t('REPORTS_USES')}`}
                tone="success"
              />
            ))}
            <View style={styles.totalRow}>
              <Text variant="sm" color="caption">
                REPORTS_DISCOUNT_TOTAL
              </Text>
              <Text variant="md" fontFamily="font700" autoTranslate={false}>
                {formatMoney(catalog.offersDiscountTotal)}
              </Text>
            </View>
          </View>
        ) : (
          <EmptyState isCompact icon="ticketPercent" title="REPORTS_NO_OFFERS" />
        )}
      </SectionCard>

      {!!data.aiUnits && (
        <SectionCard title="AI_UNITS">
          <AiUnitsSummary stats={data.aiUnits} />
        </SectionCard>
      )}

      <SectionCard title="REPORTS_DOCTOR_WORKLOADS">
        {data.doctorWorkloads.length ? (
          <View style={styles.stack}>
            {data.doctorWorkloads.map((row) => (
              <BarRow
                key={row.doctorId}
                label={row.doctorName}
                autoTranslate={false}
                value={row.appointments}
                max={maxWorkload}
                valueText={formatNumber(row.appointments)}
                caption={`${formatNumber(row.completed)} ${t('REPORTS_COMPLETED')}`}
                tone="info"
              />
            ))}
          </View>
        ) : (
          <EmptyState isCompact icon="stethoscope" title="REPORTS_NO_WORKLOADS" />
        )}
      </SectionCard>
    </Fragment>
  );
}

/** Clinic reports for a period: KPIs, appointment statuses, users, catalog, AI units, doctors. */
export default function Reports() {
  const router = useRouter();
  const { can } = useSession();
  const canView = can('reports');
  const [period, setPeriod] = useState<`${ReportPeriodDays}`>('30');
  const { data, isLoading, isFetching, isError, refetch } = useGetReportsOverviewQuery(
    { days: Number(period) as ReportPeriodDays },
    { skip: !canView }
  );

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
      <ChipGroup options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
      <Button
        title="REPORTS_EXPORT_PATIENTS"
        variant="outlined"
        prefix={<Icon name="download" size={18} color="action" />}
        onPress={() => router.push('/reports/export')}
      />

      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ReportsSkeleton />}
      >
        {!!data && (
          <View style={[styles.content, isFetching && styles.refreshing]}>
            <ReportsContent data={data} />
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
