import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import RecruitCard from '../RecruitCard';

const recruit = {
  name: 'Marko Bilic',
  position: 'G',
  birth_year: '2006',
  current_team: 'Bismarck Bobcats',
  player_photo: 'https://files.eliteprospects.com/layout/players/bilic.jpg',
};

test('shows the player photo', () => {
  render(<RecruitCard recruit={recruit} />);
  expect(screen.getByRole('img', { name: 'Marko Bilic' })).toHaveAttribute('src', recruit.player_photo);
});

test('falls back to a position placeholder when the photo is missing or fails', () => {
  const { container, rerender } = render(<RecruitCard recruit={{ ...recruit, player_photo: '' }} />);
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(container.querySelector('.player-photo-placeholder')).toHaveTextContent('G');

  rerender(<RecruitCard key="with-photo" recruit={recruit} />);
  fireEvent.error(screen.getByRole('img', { name: 'Marko Bilic' }));
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
