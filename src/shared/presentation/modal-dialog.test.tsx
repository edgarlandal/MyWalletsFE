import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { ModalDialog } from './modal-dialog';

function Harness({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(false);
  return <>
    <button onClick={() => setOpen(true)}>Abrir</button>
    {open && <ModalDialog labelledBy="t" onClose={() => { onClose(); setOpen(false); }}><h2 id="t">Pago</h2><button>X</button><input aria-label="Monto" /></ModalDialog>}
  </>;
}

describe('ModalDialog', () => {
  it('starts on the first field, closes on Esc (cancel) and returns focus to the opener', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByRole('button', { name: 'Abrir' });
    opener.focus();
    fireEvent.click(opener);
    expect(document.activeElement).toBe(screen.getByLabelText('Monto'));

    fireEvent(document.querySelector('dialog')!, new Event('cancel', { cancelable: true }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(document.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
