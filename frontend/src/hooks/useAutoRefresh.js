import { useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for auto-refreshing data at specified intervals
 * @param {Function} refreshFunction - Function to call for refreshing data
 * @param {number} interval - Refresh interval in milliseconds (default: 30000ms = 30s)
 * @param {boolean} enabled - Whether auto-refresh is enabled (default: true)
 * @param {Array} dependencies - Dependencies that should trigger a refresh when changed
 */
export const useAutoRefresh = (
  refreshFunction,
  interval = 30000,
  enabled = true,
  dependencies = []
) => {
  const intervalRef = useRef(null);
  const refreshFunctionRef = useRef(refreshFunction);

  // Update the ref when refreshFunction changes
  useEffect(() => {
    refreshFunctionRef.current = refreshFunction;
  }, [refreshFunction]);

  const startAutoRefresh = useCallback(() => {
    if (!enabled || intervalRef.current) return;

    intervalRef.current = setInterval(() => {
      if (refreshFunctionRef.current) {
        refreshFunctionRef.current();
      }
    }, interval);
  }, [interval, enabled]);

  const stopAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const restartAutoRefresh = useCallback(() => {
    stopAutoRefresh();
    if (enabled) {
      startAutoRefresh();
    }
  }, [stopAutoRefresh, startAutoRefresh, enabled]);

  // Start auto-refresh when enabled
  useEffect(() => {
    if (enabled) {
      startAutoRefresh();
    } else {
      stopAutoRefresh();
    }

    return stopAutoRefresh;
  }, [enabled, startAutoRefresh, stopAutoRefresh]);

  // Restart auto-refresh when dependencies change
  useEffect(() => {
    if (dependencies.length > 0) {
      restartAutoRefresh();
    }
  }, dependencies); // eslint-disable-line

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAutoRefresh();
    };
  }, [stopAutoRefresh]);

  return {
    startAutoRefresh,
    stopAutoRefresh,
    restartAutoRefresh,
    isActive: intervalRef.current !== null
  };
};

export default useAutoRefresh;
