import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface AdminUser {
  email: string;
}

interface AuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const SESSION_KEY = "save-ride-gulu:admin-session";
const CREDENTIALS_KEY = "save-ride-gulu:admin-credentials";
const DEFAULT_EMAIL = "admin@saveride.com";
const DEFAULT_PASSWORD = "admin@123";

interface StoredCredentials {
  email: string;
  password: string;
}

function loadCredentials(): StoredCredentials {
  const raw = localStorage.getItem(CREDENTIALS_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as StoredCredentials;
      if (parsed.email && parsed.password) return parsed;
    } catch {
      // fall through to defaults
    }
  }
  return { email: DEFAULT_EMAIL, password: DEFAULT_PASSWORD };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(SESSION_KEY);
    if (stored) {
      try {
        setUser(JSON.parse(stored) as AdminUser);
      } catch {
        localStorage.removeItem(SESSION_KEY);
      }
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    setError(null);
    const creds = loadCredentials();
    if (email.trim().toLowerCase() !== creds.email.toLowerCase() || password !== creds.password) {
      setError("Invalid email or password");
      throw new Error("Invalid credentials");
    }
    const admin: AdminUser = { email: creds.email };
    localStorage.setItem(SESSION_KEY, JSON.stringify(admin));
    setUser(admin);
  };

  const signOut = async () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const creds = loadCredentials();
    if (currentPassword !== creds.password) {
      throw new Error("Current password is incorrect");
    }
    if (newPassword.length < 6) {
      throw new Error("New password must be at least 6 characters");
    }
    const updated: StoredCredentials = { email: creds.email, password: newPassword };
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, changePassword, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
