/**
 * Central Inventory Event Bus for End-to-End Real-Time Synchronization.
 * Allows components across the application to broadcast and react to inventory changes
 * (sales, stock inward/outward, reorder approval, academic events).
 */

const EVENT_NAME = 'smart_stationery_inventory_sync';

export const inventoryEventBus = {
  emit: (type, payload = {}) => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(EVENT_NAME, {
          detail: { type, payload, timestamp: Date.now() },
        })
      );
    }
  },

  subscribe: (callback) => {
    if (typeof window === 'undefined') return () => {};

    const handler = (event) => {
      if (callback && event.detail) {
        callback(event.detail);
      }
    };

    window.addEventListener(EVENT_NAME, handler);
    return () => {
      window.removeEventListener(EVENT_NAME, handler);
    };
  },
};
