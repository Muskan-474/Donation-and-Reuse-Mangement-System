export const NOTIFICATIONS_CHANGED_EVENT = 'sharehope:notifications-changed';

export function announceNotificationsChanged() {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}
