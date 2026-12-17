import { Component, Suspense } from 'react';
import { act, render, screen } from '@testing-library/react';
import { installPreloadRecovery } from '../preloadRecovery';
import { lazyRoute } from '../lazyRoute';

const BUILD = '/assets/index-build-a.js';
const RELOAD_KEY = 'fup:preload-reloaded-build';

function browserWindow() {
  return Object.assign(new EventTarget(), {
    sessionStorage: window.sessionStorage,
    location: { reload: jest.fn() },
  });
}

// Mirrors Vite's preload helper (`baseModule().catch(handlePreloadError)`):
// a prevented vite:preloadError makes the dynamic import resolve to undefined.
function vitePreload(baseModule, target) {
  return baseModule().catch((err) => {
    const event = new Event('vite:preloadError', { cancelable: true });
    event.payload = err;
    target.dispatchEvent(event);
    if (!event.defaultPrevented) throw err;
  });
}

class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) return <p role="alert">{this.state.error.message}</p>;
    return this.props.children;
  }
}

function renderRoute(Route) {
  return render(
    <ErrorBoundary>
      <Suspense fallback={<p>Loading...</p>}>
        <Route />
      </Suspense>
    </ErrorBoundary>
  );
}

async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

const chunkError = () =>
  new TypeError('Failed to fetch dynamically imported module: /assets/Home-old.js');

beforeEach(() => {
  window.sessionStorage.clear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

test('renders the route once its chunk loads', async () => {
  const Home = lazyRoute(() => Promise.resolve({ default: () => <h1>Home page</h1> }));
  renderRoute(Home);

  expect(await screen.findByRole('heading', { name: 'Home page' })).toBeInTheDocument();
});

test('stays on the loading fallback when the import resolves to undefined', async () => {
  const Home = lazyRoute(() => Promise.resolve(undefined));
  renderRoute(Home);
  await settle();

  expect(screen.getByText('Loading...')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(console.error).not.toHaveBeenCalled();
});

test('waits for the recovery reload instead of rendering an error', async () => {
  const target = browserWindow();
  installPreloadRecovery(BUILD, target);
  const Home = lazyRoute(() => vitePreload(() => Promise.reject(chunkError()), target));
  renderRoute(Home);
  await settle();

  expect(target.location.reload).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Loading...')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(console.error).not.toHaveBeenCalled();
});

test('propagates the rejection when the import rejects', async () => {
  const error = chunkError();
  const Home = lazyRoute(() => Promise.reject(error));
  renderRoute(Home);

  expect(await screen.findByRole('alert')).toHaveTextContent(error.message);
});

test('surfaces the failure when recovery already reloaded for this build', async () => {
  window.sessionStorage.setItem(RELOAD_KEY, BUILD);
  const target = browserWindow();
  installPreloadRecovery(BUILD, target);
  const Home = lazyRoute(() => vitePreload(() => Promise.reject(chunkError()), target));
  renderRoute(Home);

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Failed to fetch dynamically imported module'
  );
  expect(target.location.reload).not.toHaveBeenCalled();
});
