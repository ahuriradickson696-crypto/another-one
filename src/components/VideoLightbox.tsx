import { X } from 'lucide-react';
import { useDialog } from '@/hooks/useDialog';

/** Opens the campus video on demand. YouTube is only contacted once a visitor presses play. */
export function VideoLightbox({
  videoId,
  title = 'Avance International University campus video',
  onClose,
}: {
  videoId: string;
  title?: string;
  onClose: () => void;
}) {
  const { overlayRef, panelRef } = useDialog(true, onClose);
  const params = new URLSearchParams({ autoplay: '1', rel: '0', modestbranding: '1', playsinline: '1' });

  return (
    <div ref={overlayRef} className="video-lightbox">
      <div ref={panelRef} className="video-lightbox-inner" role="dialog" aria-modal="true" aria-label={title}>
        <button type="button" className="video-lightbox-close" onClick={onClose} aria-label="Close video">
          <X size={20} aria-hidden="true" />
        </button>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    </div>
  );
}
