// SMTP
export const EMAIL_QUEUE = 'email_queue';
export const EMAIL_SERVICE = 'email_service';
export const SMTP_EVENT_PATTERN = 'smtp.send';

export const SMTP_DISPATCH_INTERVAL_MS = 10_000;
export const SMTP_DISPATCH_BATCH_SIZE = 100;
export const SMTP_RETRY_INTERVAL_MS = 60_000;
export const SMTP_MAX_ATTEMPTS = 5;
export const SMTP_PROCESSING_TIMEOUT_MS = 7 * 60_000;
export const SMTP_CONNECTION_TIMEOUT_MS = 30_000;
export const SMTP_SOCKET_TIMEOUT_MS = 5 * 60_000;
export const SMTP_GREETING_TIMEOUT_MS = 30_000;
export const SMTP_SEND_TIMEOUT_MS = 5 * 60_000;
export const SMTP_TEST_CONNECTION_TIMEOUT_MS = 10_000;
export const SMTP_TEST_SOCKET_TIMEOUT_MS = 10_000;
export const SMTP_TEST_GREETING_TIMEOUT_MS = 10_000;