export interface VoiceMessageProps {
  uri: string;
  /** Known duration from the message metadata (before the file loads). */
  durationSec?: number | null;
  /** On a dark (action) bubble: light controls. */
  isOnAction?: boolean;
}
