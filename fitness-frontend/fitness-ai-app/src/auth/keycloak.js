import Keycloak from 'keycloak-js';

/**
 * Single Keycloak instance shared across the app.
 * Realm / client values must match your Keycloak setup.
 *
 * Your gateway uses:
 *   jwk-set-uri: http://localhost:8181/realms/fitness-realm/...
 * so the realm is "fitness-realm" and Keycloak runs on port 8181.
 *
 * Change clientId to whatever you registered in Keycloak
 * (a public client with Standard Flow enabled).
 */
const keycloak = new Keycloak({
  url: 'http://localhost:8181',
  realm: 'fitness-realm',
  clientId: 'fitness-frontend',
});

export default keycloak;
