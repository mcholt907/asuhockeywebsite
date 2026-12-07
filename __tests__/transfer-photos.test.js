jest.mock('../server/scrapers/recruiting', () => ({ scrapePlayerProfile: jest.fn() }));
jest.mock('../server/lib/request-helper', () => ({
  requestWithRetry: jest.fn(),
  delayBetweenRequests: jest.fn(() => Promise.resolve()),
}));

const { scrapePlayerProfile } = require('../server/scrapers/recruiting');
const { addIncomingPhotos } = require('../server/scrapers/transfers');

const NOW = new Date('2026-12-07T12:00:00Z');
const PHOTO = 'https://files.eliteprospects.com/layout/players/new.jpg';

function transfer(playerId, transferDate) {
  return {
    playerId,
    playerName: `Player ${playerId}`,
    playerUrl: `https://www.eliteprospects.com/player/${playerId}/player-${playerId}`,
    transferDate,
  };
}

beforeEach(() => scrapePlayerProfile.mockReset());

test('fetches photos only for incoming transfers under 150 days old', async () => {
  scrapePlayerProfile.mockResolvedValue({ player_photo: PHOTO, current_team: '' });
  const incoming = [transfer('1', '2026-12-05'), transfer('2', '2026-05-01')];

  await addIncomingPhotos(incoming, null, NOW);

  expect(scrapePlayerProfile).toHaveBeenCalledTimes(1);
  expect(scrapePlayerProfile).toHaveBeenCalledWith(incoming[0].playerUrl, {
    expectedPlayerName: 'Player 1',
  });
  expect(incoming[0].playerPhoto).toBe(PHOTO);
  expect(incoming[1].playerPhoto).toBeUndefined();
});

test('reuses photos from the previous snapshot instead of refetching', async () => {
  const known = 'https://files.eliteprospects.com/layout/players/known.jpg';
  const incoming = [transfer('1', '2026-12-05')];

  await addIncomingPhotos(incoming, { incoming: [{ playerId: '1', playerPhoto: known }] }, NOW);

  expect(scrapePlayerProfile).not.toHaveBeenCalled();
  expect(incoming[0].playerPhoto).toBe(known);
});

test('a failed or empty lookup leaves the transfer without a photo', async () => {
  scrapePlayerProfile
    .mockRejectedValueOnce(new Error('blocked'))
    .mockResolvedValueOnce({ player_photo: '', current_team: '' });
  const incoming = [transfer('1', '2026-12-05'), transfer('2', '2026-12-01')];

  await expect(addIncomingPhotos(incoming, null, NOW)).resolves.toBe(incoming);
  expect(incoming.every((t) => !('playerPhoto' in t))).toBe(true);
});
