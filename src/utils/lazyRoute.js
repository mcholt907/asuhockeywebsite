import { lazy } from 'react';

// When preloadRecovery reloads the page it calls preventDefault() on
// vite:preloadError, and Vite's preload helper then resolves the dynamic
// import() to undefined instead of rejecting. React.lazy would throw on that
// undefined module and flash the error UI (and report a misleading second
// error) just before the reload. Keep the route suspended until the reload
// replaces the page. If recovery did not reload, Vite still rejects and the
// error propagates unchanged.
function awaitRecoveryReload(module) {
  return module ?? new Promise(() => {});
}

export function lazyRoute(load) {
  return lazy(() => load().then(awaitRecoveryReload));
}
