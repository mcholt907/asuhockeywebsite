import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TransferCard from '../TransferCard';

const base = {
  playerName: 'Luke Vlooswyk',
  position: 'D',
  playerId: '801843',
  team: 'Everett Silvertips',
  transferDate: '2026-12-05',
};
const PHOTO = 'https://files.eliteprospects.com/layout/players/luke.jpg';

test('incoming card shows the player photo', () => {
  render(<TransferCard transfer={{ ...base, playerPhoto: PHOTO }} direction="incoming" />);
  expect(screen.getByRole('img', { name: 'Luke Vlooswyk' })).toHaveAttribute('src', PHOTO);
});

test('incoming card falls back to a position placeholder without a photo or on load error', () => {
  const { container } = render(
    <TransferCard transfer={{ ...base, playerPhoto: PHOTO }} direction="incoming" />,
  );
  fireEvent.error(screen.getByRole('img', { name: 'Luke Vlooswyk' }));
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(container.querySelector('.player-photo-placeholder')).toHaveTextContent('D');
});

test('outgoing card never shows a photo slot', () => {
  const { container } = render(
    <TransferCard transfer={{ ...base, playerPhoto: PHOTO }} direction="outgoing" />,
  );
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(container.querySelector('.player-photo-frame')).toBeNull();
});
