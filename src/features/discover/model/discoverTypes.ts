export type DiscoverUiState =
  | { status: 'loading' }
  | { status: 'ready'; title: string; subtitle: string }
  | { status: 'empty'; message: string }
  | { status: 'error'; code: string }
  | { status: 'unavailable'; reason: string };
