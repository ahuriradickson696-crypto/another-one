import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/**
 * Accessible modal dialog behaviour (WCAG 2.1: 2.1.1 keyboard, 2.1.2 no keyboard trap, 2.4.3 focus order):
 * - moves focus into the dialog when it opens and back to the element that opened it when it closes
 * - keeps Tab / Shift+Tab inside the dialog while it is open
 * - closes on Escape, and on a click on the backdrop (outside the panel)
 * - stops the page behind from scrolling
 *
 * Put `overlayRef` on the full-screen backdrop and `panelRef` on the dialog box inside it, and give the
 * panel role="dialog" aria-modal="true" and an accessible name (aria-label or aria-labelledby).
 * For a full-screen viewer with no separate box, attach only `overlayRef` and put the dialog role on it:
 * clicks on its empty area close it, clicks on its content do not.
 */
export function useDialog<O extends HTMLElement = HTMLDivElement, P extends HTMLElement = HTMLDivElement>(
  open: boolean,
  onClose: () => void,
) {
  const overlayRef = useRef<O>(null);
  const panelRef = useRef<P>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const overlay = overlayRef.current;
    // A full-screen viewer can be its own dialog: then only overlayRef is attached.
    const panel = panelRef.current ?? overlay;
    if (!panel) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusables = () =>
      Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.getClientRects().length > 0 || el === document.activeElement,
      );

    if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
    (focusables()[0] ?? panel).focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panel.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    // Close only when both press and release happen on the backdrop itself (not when a drag
    // that started inside the dialog, e.g. selecting text, ends outside it).
    let downOnBackdrop = false;
    const onDown = (e: MouseEvent) => { downOnBackdrop = e.target === overlay; };
    const onUp = (e: MouseEvent) => {
      if (downOnBackdrop && e.target === overlay) onCloseRef.current();
      downOnBackdrop = false;
    };

    document.addEventListener('keydown', onKey, true);
    overlay?.addEventListener('mousedown', onDown);
    overlay?.addEventListener('mouseup', onUp);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey, true);
      overlay?.removeEventListener('mousedown', onDown);
      overlay?.removeEventListener('mouseup', onUp);
      document.body.style.overflow = prevOverflow;
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [open]);

  return { overlayRef, panelRef };
}
