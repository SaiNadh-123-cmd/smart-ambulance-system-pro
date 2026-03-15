import { useState, useEffect, useRef, useCallback } from 'react';
import type { GPSCoordinate } from '../types';
import { GPS_UPDATE_INTERVAL_MS } from '../config/constants';

interface GeolocationState {
  location: GPSCoordinate | null;
  error: string | null;
  isTracking: boolean;
  accuracy: number | null;
}

export function useGeolocation(shouldTrack = false) {
  const [state, setState] = useState<GeolocationState>({
    location: null,
    error: null,
    isTracking: false,
    accuracy: null,
  });
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const options: PositionOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 2000,
  };

  const handleSuccess = useCallback((pos: GeolocationPosition) => {
    setState((prev) => ({
      ...prev,
      location: {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        timestamp: pos.timestamp,
        speed: pos.coords.speed ?? undefined,
        heading: pos.coords.heading ?? undefined,
      },
      accuracy: pos.coords.accuracy,
      isTracking: true,
      error: null,
    }));
  }, []);

  const handleError = useCallback((err: GeolocationPositionError) => {
    setState((prev) => ({ ...prev, error: err.message, isTracking: false }));
  }, []);

  // One-time get
  const getCurrentPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setState((prev) => ({ ...prev, error: 'Geolocation not supported' }));
      return;
    }
    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, options);
  }, []);

  // Continuous watch
  useEffect(() => {
    if (!shouldTrack) return;
    if (!navigator.geolocation) {
      setState((prev) => ({ ...prev, error: 'Geolocation not supported' }));
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(handleSuccess, handleError, options);

    // Additional polling to ensure rate
    intervalRef.current = setInterval(() => {
      navigator.geolocation.getCurrentPosition(handleSuccess, handleError, options);
    }, GPS_UPDATE_INTERVAL_MS);

    setState((prev) => ({ ...prev, isTracking: true }));

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
      }
      setState((prev) => ({ ...prev, isTracking: false }));
    };
  }, [shouldTrack]);

  return { ...state, getCurrentPosition };
}
