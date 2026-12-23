/**
 * Lightweight haptic feedback helper for touch devices.
 * Safely no-ops on desktop browsers or devices without Vibration API.
 */
export function triggerHaptic(pattern: number | number[] = 8): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore browser permission restrictions
    }
  }
}
