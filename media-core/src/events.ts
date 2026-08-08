import { SDKEventMap, SDKEventCallback } from './types';

export class SDKEventEmitter {
  private listeners: Record<string, Set<SDKEventCallback<any>>> = {};

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   */
  public subscribe<K extends keyof SDKEventMap>(
    event: K,
    callback: SDKEventCallback<SDKEventMap[K]>
  ): () => void {
    if (!this.listeners[event]) {
      this.listeners[event] = new Set();
    }
    this.listeners[event].add(callback);

    return () => this.unsubscribe(event, callback);
  }

  /**
   * Unsubscribe from an event.
   */
  public unsubscribe<K extends keyof SDKEventMap>(
    event: K,
    callback: SDKEventCallback<SDKEventMap[K]>
  ): void {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  /**
   * Emit an event to all subscribers.
   */
  public emit<K extends keyof SDKEventMap>(
    event: K,
    payload: SDKEventMap[K]
  ): void {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      // Create a copy to prevent issues if a listener unsubscribes during execution
      const listenersCopy = Array.from(eventListeners);
      for (const listener of listenersCopy) {
        try {
          listener(payload);
        } catch (error) {
          console.error(`Error in listener for event "${event}":`, error);
        }
      }
    }
  }
}
