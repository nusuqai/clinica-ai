import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import {
  AddableService,
  CompletionDraft,
  CompletionLine,
} from '@/apis/services/appointments/types';
import { ID } from '@/apis/@types/common';
import { useCompleteVisitMutation, useGetCompletionDraftQuery } from '@/apis/services/appointments';
import showSuccessMsg from '@/utils/showSuccessMsg';

export type PreCheckDecision = '' | 'APPROVED' | 'DECLINED';

export interface CompletionLineState {
  /** "لم تتم": the service didn't happen. */
  isRemoved: boolean;
  quantity: string;
  price: string;
  decision: PreCheckDecision;
  note: string;
}

export interface AddedServiceState {
  key: number;
  serviceId: ID | '';
  /** '' = paid normally. */
  patientPackageId: ID | '';
  quantity: string;
  price: string;
}

const PRICE_NEEDED = new Set(['STARTING_FROM', 'AFTER_SERVICE']);
const UNIT_PRICED = new Set(['PER_UNIT', 'TIERED']);

const toNumber = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const number = Number(trimmed);
  return Number.isNaN(number) ? null : number;
};

const initialLineState = (line: CompletionLine): CompletionLineState => ({
  isRemoved: false,
  quantity: line.input === 'quantity' || line.input === 'units' ? String(line.quantity) : '',
  price: line.input === 'price' && line.total !== null ? String(line.total) : '',
  decision: '',
  note: '',
});

/** What an added service needs, given the service and the chosen payment. */
export function addedServiceNeeds(service: AddableService | undefined, packageId: ID | '') {
  const pkg = service?.packages.find((option) => option.patientPackageId === packageId);
  return {
    needsQuantity: pkg
      ? pkg.creditType === 'UNITS'
      : !!service && UNIT_PRICED.has(service.pricingType),
    needsPrice: !pkg && !!service && PRICE_NEEDED.has(service.pricingType),
  };
}

/** Is this line still waiting for something the user must fill in? */
function lineError(line: CompletionLine, state: CompletionLineState | undefined) {
  if (!state || state.isRemoved) return null;
  if (line.needsDecision && !state.decision) return 'APPT_DECISION_REQUIRED';
  if (line.needsDecision && state.decision === 'DECLINED') return null;
  if ((line.input === 'quantity' || line.input === 'units') && toNumber(state.quantity) === null) {
    return 'APPT_QUANTITY_REQUIRED';
  }
  if (line.input === 'price' && toNumber(state.price) === null) return 'APPT_PRICE_REQUIRED';
  return null;
}

interface UseCompleteVisitReturn {
  draft: CompletionDraft | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  lines: Record<ID, CompletionLineState>;
  patchLine: (itemId: ID, patch: Partial<CompletionLineState>) => void;
  added: AddedServiceState[];
  addService: () => void;
  patchAdded: (key: number, patch: Partial<AddedServiceState>) => void;
  removeAdded: (key: number) => void;
  /** Services not already on the visit (for the "extra service" picker). */
  availableToAdd: (current: ID | '') => AddableService[];
  paid: Record<ID, boolean>;
  togglePaid: (packageId: ID) => void;
  /** Per-line error keys shown after a submit attempt. */
  errors: Record<string, string>;
  submit: () => Promise<void>;
  isSubmitting: boolean;
}

/** Complete-visit form: final quantities/prices, pre-check decisions, extra services, payments. */
export default function useCompleteVisit(appointmentId: ID): UseCompleteVisitReturn {
  const router = useRouter();
  const draftQuery = useGetCompletionDraftQuery(appointmentId);
  const [completeVisit, { isLoading: isSubmitting }] = useCompleteVisitMutation();
  const draft = draftQuery.data;

  const [lines, setLines] = useState<Record<ID, CompletionLineState>>({});
  const [added, setAdded] = useState<AddedServiceState[]>([]);
  const [paid, setPaid] = useState<Record<ID, boolean>>({});
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);

  // Reset the form whenever a new draft arrives (adjusting state during render).
  const [syncedDraft, setSyncedDraft] = useState<CompletionDraft | undefined>(undefined);
  if (draft && draft !== syncedDraft) {
    setSyncedDraft(draft);
    setLines(Object.fromEntries(draft.lines.map((line) => [line.itemId, initialLineState(line)])));
    setPaid(Object.fromEntries(draft.unpaidPackages.map((pkg) => [pkg.id, false])));
    setAdded([]);
  }

  const addableById = useMemo(
    () => new Map((draft?.addable ?? []).map((service) => [service.id, service])),
    [draft]
  );

  const errors = useMemo(() => {
    if (!draft || !hasTriedSubmit) return {};
    const result: Record<string, string> = {};
    draft.lines.forEach((line) => {
      const error = lineError(line, lines[line.itemId]);
      if (error) result[line.itemId] = error;
    });
    added.forEach((item) => {
      const key = `added-${item.key}`;
      if (!item.serviceId) {
        result[key] = 'APPT_SERVICE_REQUIRED';
        return;
      }
      const needs = addedServiceNeeds(addableById.get(item.serviceId), item.patientPackageId);
      if (needs.needsQuantity && toNumber(item.quantity) === null) {
        result[key] = 'APPT_QUANTITY_REQUIRED';
      } else if (needs.needsPrice && toNumber(item.price) === null) {
        result[key] = 'APPT_PRICE_REQUIRED';
      }
    });
    return result;
  }, [draft, hasTriedSubmit, lines, added, addableById]);

  const patchLine = (itemId: ID, patch: Partial<CompletionLineState>) =>
    setLines((current) => ({ ...current, [itemId]: { ...current[itemId], ...patch } }));

  const patchAdded = (key: number, patch: Partial<AddedServiceState>) =>
    setAdded((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  const availableToAdd = (currentId: ID | '') => {
    const taken = new Set([
      ...(draft?.lines ?? [])
        .filter((line) => !lines[line.itemId]?.isRemoved)
        .map((line) => line.serviceId),
      ...added.map((item) => item.serviceId).filter((id) => id && id !== currentId),
    ]);
    return (draft?.addable ?? []).filter((service) => !taken.has(service.id));
  };

  const submit = async () => {
    if (!draft) return;
    setHasTriedSubmit(true);
    const hasLineErrors = draft.lines.some((line) => lineError(line, lines[line.itemId]));
    const hasAddedErrors = added.some((item) => {
      if (!item.serviceId) return true;
      const needs = addedServiceNeeds(addableById.get(item.serviceId), item.patientPackageId);
      return (
        (needs.needsQuantity && toNumber(item.quantity) === null) ||
        (needs.needsPrice && toNumber(item.price) === null)
      );
    });
    if (hasLineErrors || hasAddedErrors) return;

    try {
      const result = await completeVisit({
        id: appointmentId,
        body: {
          lines: draft.lines.map((line) => {
            const state = lines[line.itemId];
            return {
              itemId: line.itemId,
              remove: state?.isRemoved || undefined,
              finalQuantity: toNumber(state?.quantity ?? ''),
              finalPrice: toNumber(state?.price ?? ''),
              ...(line.needsDecision && {
                preCheckDecision: state?.decision || null,
                preCheckNote: state?.note.trim() || null,
              }),
            };
          }),
          add: added
            .filter((item) => item.serviceId)
            .map((item) => ({
              serviceId: item.serviceId as ID,
              patientPackageId: item.patientPackageId || null,
              quantity: toNumber(item.quantity),
              finalQuantity: toNumber(item.quantity),
              finalPrice: toNumber(item.price),
            })),
          confirmPaymentFor: Object.entries(paid)
            .filter(([, isPaid]) => isPaid)
            .map(([id]) => id),
        },
      }).unwrap();
      showSuccessMsg({
        msg: t(result.rewardsGranted ? 'APPT_COMPLETED_WITH_REWARDS' : 'APPT_COMPLETED'),
      });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return {
    draft,
    isLoading: draftQuery.isLoading,
    isError: draftQuery.isError,
    refetch: () => void draftQuery.refetch(),
    lines,
    patchLine,
    added,
    addService: () =>
      setAdded((current) => [
        ...current,
        { key: Date.now(), serviceId: '', patientPackageId: '', quantity: '', price: '' },
      ]),
    patchAdded,
    removeAdded: (key) => setAdded((current) => current.filter((item) => item.key !== key)),
    availableToAdd,
    paid,
    togglePaid: (packageId) =>
      setPaid((current) => ({ ...current, [packageId]: !current[packageId] })),
    errors,
    submit,
    isSubmitting,
  };
}
