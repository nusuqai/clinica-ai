export interface ImageViewerProps {
  /** Image to show full screen; null hides the viewer. */
  uri: string | null;
  onClose: () => void;
}
