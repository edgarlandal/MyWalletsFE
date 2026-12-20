'use client';

import { useEffect, useRef } from 'react';

type ModalDialogProps = {
  labelledBy: string;
  /** Esc and backdrop clicks call this; the caller decides (e.g. confirm unsaved changes). */
  onClose: () => void;
  role?: 'dialog' | 'alertdialog';
  closeOnBackdrop?: boolean;
  children: React.ReactNode;
};

/** Native <dialog> in modal mode: the browser makes the page inert (focus stays inside) and fires `cancel` on Esc. */
export function ModalDialog({ labelledBy, onClose, role = 'dialog', closeOnBackdrop = false, children }: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // jsdom has no showModal; the open attribute keeps tests rendering the content.
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    // Alert dialogs keep the browser's choice (the first button, Cancel); forms start on their first field.
    if (role === 'dialog') dialog.querySelector<HTMLElement>('input:not([type="hidden"]), select, textarea')?.focus();
    const cancel = (event: Event) => { event.preventDefault(); onCloseRef.current(); };
    dialog.addEventListener('cancel', cancel);
    return () => {
      dialog.removeEventListener('cancel', cancel);
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      opener?.focus();
    };
  }, [role]);

  return <dialog
    ref={ref}
    className="dialog-card"
    role={role === 'alertdialog' ? 'alertdialog' : undefined}
    aria-labelledby={labelledBy}
    onMouseDown={(event) => {
      // A click on the dialog element itself (not its content) landed on the backdrop.
      if (closeOnBackdrop && event.target === event.currentTarget) {
        const box = event.currentTarget.getBoundingClientRect();
        const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
        if (outside) onClose();
      }
    }}
  >{children}</dialog>;
}
