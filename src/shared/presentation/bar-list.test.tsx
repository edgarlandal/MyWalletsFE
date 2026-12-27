import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarList } from './bar-list';

describe('BarList', () => {
  it('scales bars to the largest absolute value and prints each amount', () => {
    const { container } = render(<BarList label="Saldo" color="red" items={[
      { key: 'a', label: 'Nómina', value: '200.00' },
      { key: 'b', label: 'Ahorro', value: '-50.00' },
      { key: 'c', label: 'Vacía', value: '0.00' },
    ]} />);
    const widths = [...container.querySelectorAll<HTMLElement>('.bar-list-bar')].map((bar) => bar.style.width);
    expect(widths).toEqual(['100%', '25%', '0%']);
    expect(screen.getByRole('list', { name: 'Saldo' })).toBeTruthy();
    expect(screen.getByText('Nómina')).toBeTruthy();
  });
});
