import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FestiveEffects, turnOn } from '../src/native';

const Svg = ({ xml }: { xml: string }) => <i data-testid="svg" dangerouslySetInnerHTML={{ __html: xml }} />;
afterEach(() => { cleanup(); act(() => turnOn()); });

it('shows nothing on an ordinary day', () => { const { container } = render(<FestiveEffects date="2027-07-20" />); expect(container.innerHTML).toBe(''); });
it('works without an SVG library, and draws decorations with one', () => {
  const r = render(<FestiveEffects date="2027-10-29" />); expect(screen.getByText('Happy Diwali')).toBeTruthy(); expect(screen.queryAllByTestId('svg')).toHaveLength(0);
  r.rerender(<FestiveEffects date="2027-10-29" SvgXml={Svg} />); expect(screen.queryAllByTestId('svg').length).toBeGreaterThan(3);
});
it('turns off and on, and saves the choice', async () => {
  const storage = { getItem: vi.fn(async () => null), setItem: vi.fn(async () => {}) };
  render(<FestiveEffects date="2027-10-29" storage={storage} />);
  fireEvent.click(await screen.findByText('Turn off')); expect(screen.queryByText('Happy Diwali')).toBeNull(); expect(storage.setItem).toHaveBeenLastCalledWith('festive-effects', 'off');
  fireEvent.click(screen.getByText('Turn effects on')); expect(screen.getByText('Happy Diwali')).toBeTruthy(); expect(storage.setItem).toHaveBeenLastCalledWith('festive-effects', 'on');
});
it('starts off when that was saved', async () => {
  render(<FestiveEffects date="2027-10-29" storage={{ getItem: async () => 'off', setItem: async () => {} }} />);
  expect(await screen.findByText('Turn effects on')).toBeTruthy(); expect(screen.queryByText('Happy Diwali')).toBeNull();
});
