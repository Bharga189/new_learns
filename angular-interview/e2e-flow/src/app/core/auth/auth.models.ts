export interface User {
  email: string;
  name: string;
}

/** What the API returns on a successful login. */
export interface Session {
  token: string;
  user: User;
}

export interface Credentials {
  email: string;
  password: string;
}

/** localStorage key used to survive a page reload. */
export const SESSION_STORAGE_KEY = 'e2e-flow.session';
