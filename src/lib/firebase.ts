import { FirebaseApp, FirebaseOptions, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';

interface SomnaraFirebaseConfig extends FirebaseOptions {
  firestoreDatabaseId?: string;
  oAuthClientId?: string;
  recaptchaSiteKey?: string;
}

function loadFirebaseConfig(): SomnaraFirebaseConfig {
  const fromEnv = import.meta.env.VITE_FIREBASE_CONFIG;
  if (fromEnv && fromEnv.trim().length > 0) {
    try {
      const parsed = JSON.parse(fromEnv) as SomnaraFirebaseConfig;
      if (!parsed.apiKey || !parsed.projectId) {
        throw new Error('VITE_FIREBASE_CONFIG must include at least apiKey and projectId.');
      }
      return parsed;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to parse VITE_FIREBASE_CONFIG: ${message}`);
    }
  }

  // Local-dev fallback: optional companion file next to package.json. This
  // path is gitignored so a developer's personal keys never land in the repo.
  try {
    const localConfig = (
      import.meta.glob('../firebase-config.local.json', {
        eager: true,
        import: 'default',
      }) as Record<string, unknown>
    )['../firebase-config.local.json'] as SomnaraFirebaseConfig | undefined;
    if (localConfig && localConfig.apiKey && localConfig.projectId) {
      return localConfig;
    }
  } catch {
    // Swallow — fall through to the explicit error below.
  }

  throw new Error(
    'No Firebase config found. Set VITE_FIREBASE_CONFIG in your environment, ' +
      'or create firebase-config.local.json at the project root for local dev. ' +
      'See firebase-config.example.json for the expected shape.'
  );
}

const firebaseConfig = loadFirebaseConfig();
const app: FirebaseApp = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId ?? '(default)');
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
