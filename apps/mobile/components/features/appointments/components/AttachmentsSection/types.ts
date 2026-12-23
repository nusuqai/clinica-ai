import { Attachment, ID } from '@/apis/@types/common';

export interface AttachmentsSectionProps {
  appointmentId: ID;
  attachments: Attachment[];
}
