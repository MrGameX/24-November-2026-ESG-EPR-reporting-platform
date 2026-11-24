import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { ReportParties } from './types/report';
import { HazardousWasteEntry } from './types/hazardous';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export interface SavedHazardousReport {
  reportId: string;
  ownerId: string;
  title: string;
  parties: ReportParties;
  entries: HazardousWasteEntry[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const signInWithGooglePopup = async (): Promise<User> => {
  const credential = await signInWithPopup(auth, googleProvider);
  const user = credential.user;
  await ensurePrivateUserProfile(user);
  return user;
};

export const signOutHazardousPortal = async (): Promise<void> => {
  await signOut(auth);
};

export const ensurePrivateUserProfile = async (user: User): Promise<void> => {
  const path = `users/${user.uid}/private/profile`;
  const ref = doc(db, 'users', user.uid, 'private', 'profile');
  try {
    let exists = false;
    try {
      const snap = await getDocFromServer(ref);
      exists = snap.exists();
    } catch {
      exists = false;
    }

    const email = (user.email || 'unknown@example.com').slice(0, 254);
    const displayName = (user.displayName || email.split('@')[0] || 'Operator').slice(0, 120);

    if (exists) {
      await setDoc(
        ref,
        {
          uid: user.uid,
          email,
          displayName,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(ref, {
        uid: user.uid,
        email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const sanitizePartiesForFirestore = (
  parties: ReportParties
): ReportParties => ({
  recyclerName: String(parties.recyclerName || '').slice(0, 160),
  corporateClient: String(parties.corporateClient || '').slice(0, 160),
  siteProvince: String(parties.siteProvince || '').slice(0, 160),
  reportingPeriod: String(parties.reportingPeriod || '').slice(0, 160),
  opsManager: String(parties.opsManager || '').slice(0, 160),
  reportDate: String(parties.reportDate || '').slice(0, 32),
  reportReference: String(parties.reportReference || '').slice(0, 120),
});

export const sanitizeHazardousEntriesForFirestore = (
  entries: HazardousWasteEntry[]
): HazardousWasteEntry[] =>
  entries.slice(0, 50).map((e) => {
    const clean: HazardousWasteEntry = {
      id: String(e.id || '').slice(0, 128),
      presetCategory: e.presetCategory,
      streamDescription: String(e.streamDescription || '').slice(0, 160),
      sawicCode: e.sawicCode,
      hazardRating: e.hazardRating,
      landfillType: e.landfillType,
      quantity: Number.isFinite(Number(e.quantity)) ? Math.max(0, Number(e.quantity)) : 0,
      unit: e.unit,
      densityKgPerLitre: Number.isFinite(Number(e.densityKgPerLitre))
        ? Math.max(0, Math.min(25, Number(e.densityKgPerLitre)))
        : 0,
      nonRecoveredResidueKg: Number.isFinite(Number(e.nonRecoveredResidueKg))
        ? Math.max(0, Number(e.nonRecoveredResidueKg))
        : 0,
      treatmentRoute: e.treatmentRoute,
      weighbridgeTicketNo: String(e.weighbridgeTicketNo || '').slice(0, 120),
      transporterRef: String(e.transporterRef || '').slice(0, 120),
      receivingFacility: String(e.receivingFacility || '').slice(0, 160),
      certificateStatus: e.certificateStatus,
      certificateRef: String(e.certificateRef || '').slice(0, 120),
    };
    if (e.fileName) clean.fileName = String(e.fileName).slice(0, 180);
    if (e.fileSize) clean.fileSize = String(e.fileSize).slice(0, 32);
    if (e.uploadTimestamp) clean.uploadTimestamp = String(e.uploadTimestamp).slice(0, 48);
    return clean;
  });

export const saveHazardousReportToFirestore = async (
  uid: string,
  reportId: string,
  parties: ReportParties,
  entries: HazardousWasteEntry[],
  isExisting: boolean
): Promise<void> => {
  const safeId = reportId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `haz_${Date.now()}`;
  const path = `users/${uid}/hazardousReports/${safeId}`;
  const ref = doc(db, 'users', uid, 'hazardousReports', safeId);

  const clientLabel = parties.corporateClient.trim() || 'Untitled Hazardous Report';
  const periodLabel = parties.reportingPeriod.trim();
  const title = (periodLabel ? `${clientLabel} — ${periodLabel}` : clientLabel).slice(0, 180);

  const cleanParties = sanitizePartiesForFirestore(parties);
  const cleanEntries = sanitizeHazardousEntriesForFirestore(entries);

  try {
    if (isExisting) {
      await setDoc(
        ref,
        {
          title,
          parties: cleanParties,
          entries: cleanEntries,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(ref, {
        reportId: safeId,
        ownerId: uid,
        title,
        parties: cleanParties,
        entries: cleanEntries,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
};

export const deleteHazardousReportFromFirestore = async (
  uid: string,
  reportId: string
): Promise<void> => {
  const path = `users/${uid}/hazardousReports/${reportId}`;
  const ref = doc(db, 'users', uid, 'hazardousReports', reportId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

export const subscribeHazardousReports = (
  uid: string,
  onData: (reports: SavedHazardousReport[]) => void,
  onError: (err: Error) => void
): (() => void) => {
  const path = `users/${uid}/hazardousReports`;
  const q = query(
    collection(db, 'users', uid, 'hazardousReports'),
    where('ownerId', '==', uid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedHazardousReport[] = snapshot.docs.map((d) => {
        const data = d.data() as SavedHazardousReport;
        return {
          ...data,
          reportId: data.reportId || d.id,
        };
      });
      items.sort(
        (a, b) =>
          (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0)
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
};
