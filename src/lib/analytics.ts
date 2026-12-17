import Constants from 'expo-constants';

/**
 * Canonical 12 MVP analytics events (Product Blueprint 10.1 & Backend Blueprint 6.4).
 * Raw search queries and personal identifiers are intentionally excluded for privacy.
 */
export type AnalyticsEventName =
  | 'app_open'
  | 'onboarding_completed'
  | 'feed_impression'
  | 'product_view'
  | 'product_saved'
  | 'product_passed'
  | 'search_submitted'
  | 'voice_search_started'
  | 'merchant_outbound_clicked'
  | 'notification_opened'
  | 'feedback_submitted'
  | 'app_error';

export type AnalyticsPayloadMap = {
  app_open: { session_id: string; app_version: string };
  onboarding_completed: { session_id: string };
  feed_impression: { product_id: string; position: number; feed_session_id: string };
  product_view: { product_id: string };
  product_saved: { product_id: string };
  product_passed: { product_id: string };
  search_submitted: { query_length: number; filters_count: number; results_count: number };
  voice_search_started: { session_id: string };
  merchant_outbound_clicked: { offer_id: string; click_id: string };
  notification_opened: { notification_type: string };
  feedback_submitted: { category: string };
  app_error: { screen: string; error_code: string; app_version: string };
};

export interface RecordedAnalyticsEvent<K extends AnalyticsEventName = AnalyticsEventName> {
  id: string;
  event_type: K;
  metadata: AnalyticsPayloadMap[K];
  created_at: string;
}

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
const SESSION_ID = `demo-sess-${Date.now().toString(36)}`;

const eventQueue: RecordedAnalyticsEvent[] = [];
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

/** Records a validated analytics event into the session buffer (replaced by ingest_events_v1 later). */
export function trackEvent<K extends AnalyticsEventName>(
  eventType: K,
  metadata: AnalyticsPayloadMap[K],
): void {
  const entry: RecordedAnalyticsEvent<K> = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    event_type: eventType,
    metadata,
    created_at: new Date().toISOString(),
  };
  eventQueue.unshift(entry);
  if (eventQueue.length > 50) {
    eventQueue.length = 50;
  }
  notifyListeners();
}

export function getAnalyticsSessionId(): string {
  return SESSION_ID;
}

export function getAppVersion(): string {
  return APP_VERSION;
}

export function getRecordedEvents(): readonly RecordedAnalyticsEvent[] {
  return eventQueue;
}

export function subscribeAnalytics(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Generates an opaque random click_id without carrying user_id (BB 6.4). */
export function createOutboundClickId(): string {
  return `clk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
