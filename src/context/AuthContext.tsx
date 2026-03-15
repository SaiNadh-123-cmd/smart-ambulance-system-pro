import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { AuthState, Driver, PoliceOfficer, UserRole } from '../types';
import { DEMO_DRIVERS, DEMO_OFFICERS } from '../config/constants';

interface AuthContextType extends AuthState {
  loginDriver: (vehicleNumber: string, password: string) => boolean;
  loginPolice: (badgeNumber: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(() => {
    try {
      const stored = localStorage.getItem('ams_auth');
      return stored ? JSON.parse(stored) : { user: null, role: null, isAuthenticated: false };
    } catch { return { user: null, role: null, isAuthenticated: false }; }
  });

  const loginDriver = useCallback((vehicleNumber: string, password: string): boolean => {
    const found = DEMO_DRIVERS.find(
      (d) => d.vehicleNumber === vehicleNumber && d.password === password
    );
    if (!found) return false;
    const driver: Driver = {
      id: found.id,
      vehicleNumber: found.vehicleNumber,
      name: found.name,
      token: `jwt_${found.id}_${Date.now()}`,
    };
    const newAuth: AuthState = { user: driver, role: 'driver', isAuthenticated: true };
    setAuth(newAuth);
    localStorage.setItem('ams_auth', JSON.stringify(newAuth));
    return true;
  }, []);

  const loginPolice = useCallback((badgeNumber: string, password: string): boolean => {
    const found = DEMO_OFFICERS.find(
      (o) => o.badgeNumber === badgeNumber && o.password === password
    );
    if (!found) return false;
    const officer: PoliceOfficer = {
      id: found.id,
      badgeNumber: found.badgeNumber,
      name: found.name,
      department: found.department,
      role: found.role,
      token: `jwt_${found.id}_${Date.now()}`,
    };
    const newAuth: AuthState = { user: officer, role: 'police', isAuthenticated: true };
    setAuth(newAuth);
    localStorage.setItem('ams_auth', JSON.stringify(newAuth));
    return true;
  }, []);

  const logout = useCallback(() => {
    setAuth({ user: null, role: null, isAuthenticated: false });
    localStorage.removeItem('ams_auth');
  }, []);

  return (
    <AuthContext.Provider value={{ ...auth, loginDriver, loginPolice, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}

export function useRole(): UserRole {
  return useAuth().role;
}
