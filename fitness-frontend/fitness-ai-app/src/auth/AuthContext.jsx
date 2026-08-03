import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import keycloak from './keycloak';

const AuthContext = createContext(null);

function parseJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

// Guard so keycloak.init() is only ever called ONCE across StrictMode double-mounts
let initStarted = false;

export function AuthProvider({ children }) {
  const [initialized, setInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  function extractUser(rawToken) {
    const claims = parseJwt(rawToken);
    if (!claims) return;
    setUser({
      id: claims.sub,
      email: claims.email || '',
      firstName: claims.given_name || '',
      lastName: claims.family_name || '',
      roles: claims.realm_access?.roles || [],
    });
  }

  useEffect(() => {
    // Prevent double-init from React StrictMode
    if (initStarted) return;
    initStarted = true;

    keycloak
      .init({
        onLoad: 'check-sso',
        silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
        pkceMethod: 'S256',
        checkLoginIframe: false,
        // Explicit redirect URI — prevents the chained-params bug
        redirectUri: window.location.origin + '/',
      })
      .then((auth) => {
        setAuthenticated(auth);
        if (auth) extractUser(keycloak.token);
        setInitialized(true);
      })
      .catch((err) => {
        console.error('Keycloak init failed:', err);
        setInitialized(true);
      });

    keycloak.onTokenExpired = () => {
      keycloak
        .updateToken(60)
        .then((refreshed) => {
          if (refreshed) extractUser(keycloak.token);
        })
        .catch(() => keycloak.login());
    };
  }, []);

  const login = useCallback(() => {
    keycloak.login({ redirectUri: window.location.origin + '/' });
  }, []);

  const logout = useCallback(() => {
    keycloak.logout({ redirectUri: window.location.origin + '/login' });
  }, []);

  const getToken = useCallback(async () => {
    try {
      await keycloak.updateToken(30);
    } catch {
      keycloak.login();
      return null;
    }
    return keycloak.token;
  }, []);

  return (
    <AuthContext.Provider value={{ initialized, authenticated, user, login, logout, getToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
