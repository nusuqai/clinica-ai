import { WhatsappNumber } from '@/apis/@types/whatsapp';

export interface NumberCardProps {
  number: WhatsappNumber;
  /** Opens the actions sheet (primary, unlink, delete, re-link). Omit for read-only cards. */
  onMore?: () => void;
  /** Shown for unlinked / disconnected / pending numbers. */
  onRelink?: () => void;
  /** Read-only note under the card (e.g. "managed by support"). */
  note?: string;
}
