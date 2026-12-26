import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  deleteDoc
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../firebase/config.json';
import {
  WorkspaceNote,
  CommercialQuote,
  TabletopDrillRun,
  WaqfidAuditSignoff,
  NoxProLabSnapshot,
  CredentialAuditLog,
  PartnerDealRegistration,
  Fips201AuditRecord
} from '../types';

const app = initializeApp(firebaseConfig.webAppConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.databaseId);

export function initAuthSession(onUserReady: (user: User) => void): () => void {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      onUserReady(user);
    } else {
      try {
        const credential = await signInAnonymously(auth);
        onUserReady(credential.user);
      } catch (err) {
        console.error('Firebase anonymous auth failure:', err);
      }
    }
  });
}

export function subscribeToWorkspaceNotes(
  userId: string,
  accountId: string,
  onNotesUpdate: (notes: WorkspaceNote[]) => void,
  onError: (error: Error) => void
): () => void {
  const notesRef = collection(db, 'users', userId, 'workspaceNotes');
  const q = query(notesRef, orderBy('createdAt', 'desc'), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const all = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<WorkspaceNote, 'id'>)
      }));
      const filtered = all.filter((n) => n.accountId === accountId);
      onNotesUpdate(filtered);
    },
    (err) => {
      console.warn('Workspace notes listener error:', err);
      onError(err);
    }
  );
}

export async function saveWorkspaceNote(
  userId: string,
  note: Omit<WorkspaceNote, 'id'>
): Promise<string> {
  const notesRef = collection(db, 'users', userId, 'workspaceNotes');
  const docRef = await addDoc(notesRef, note);
  return docRef.id;
}

export async function deleteWorkspaceNote(userId: string, noteId: string): Promise<void> {
  const noteDoc = doc(db, 'users', userId, 'workspaceNotes', noteId);
  await deleteDoc(noteDoc);
}

export function subscribeToSavedQuotes(
  userId: string,
  onQuotesUpdate: (quotes: CommercialQuote[]) => void,
  onError: (error: Error) => void
): () => void {
  const quotesRef = collection(db, 'users', userId, 'commercialQuotes');
  const q = query(quotesRef, orderBy('createdAt', 'desc'), limit(30));

  return onSnapshot(
    q,
    (snapshot) => {
      const allQuotes = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<CommercialQuote, 'id'>)
      }));
      onQuotesUpdate(allQuotes);
    },
    (err) => {
      console.warn('Commercial quotes listener error:', err);
      onError(err);
    }
  );
}

export async function saveCommercialQuote(
  userId: string,
  quote: Omit<CommercialQuote, 'id'>
): Promise<string> {
  const quotesRef = collection(db, 'users', userId, 'commercialQuotes');
  const docRef = await addDoc(quotesRef, quote);
  return docRef.id;
}

export async function deleteCommercialQuote(userId: string, quoteId: string): Promise<void> {
  const quoteDoc = doc(db, 'users', userId, 'commercialQuotes', quoteId);
  await deleteDoc(quoteDoc);
}

export function subscribeToTabletopRuns(
  userId: string,
  onRunsUpdate: (runs: TabletopDrillRun[]) => void,
  onError: (error: Error) => void
): () => void {
  const runsRef = collection(db, 'users', userId, 'tabletopRuns');
  const q = query(runsRef, orderBy('completedAt', 'desc'), limit(25));

  return onSnapshot(
    q,
    (snapshot) => {
      const runs = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<TabletopDrillRun, 'id'>)
      }));
      onRunsUpdate(runs);
    },
    (err) => {
      console.warn('Tabletop runs listener error:', err);
      onError(err);
    }
  );
}

export async function saveTabletopRun(
  userId: string,
  run: Omit<TabletopDrillRun, 'id'>
): Promise<string> {
  const runsRef = collection(db, 'users', userId, 'tabletopRuns');
  const docRef = await addDoc(runsRef, run);
  return docRef.id;
}

export async function deleteTabletopRun(userId: string, runId: string): Promise<void> {
  const runDoc = doc(db, 'users', userId, 'tabletopRuns', runId);
  await deleteDoc(runDoc);
}

export function subscribeToWaqfidSignoffs(
  userId: string,
  onSignoffsUpdate: (signoffs: WaqfidAuditSignoff[]) => void,
  onError: (error: Error) => void
): () => void {
  const ref = collection(db, 'users', userId, 'waqfidAuditSignoffs');
  const q = query(ref, orderBy('signedAt', 'desc'), limit(20));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<WaqfidAuditSignoff, 'id'>)
      }));
      onSignoffsUpdate(items);
    },
    (err) => {
      console.warn('Waqfid audit signoffs listener error:', err);
      onError(err);
    }
  );
}

export async function saveWaqfidSignoff(
  userId: string,
  signoff: Omit<WaqfidAuditSignoff, 'id'>
): Promise<string> {
  const ref = collection(db, 'users', userId, 'waqfidAuditSignoffs');
  const docRef = await addDoc(ref, signoff);
  return docRef.id;
}

export async function deleteWaqfidSignoff(userId: string, signoffId: string): Promise<void> {
  const docRef = doc(db, 'users', userId, 'waqfidAuditSignoffs', signoffId);
  await deleteDoc(docRef);
}

export function subscribeToNoxProLabSnapshots(
  userId: string,
  onSnapshotsUpdate: (snapshots: NoxProLabSnapshot[]) => void,
  onError: (error: Error) => void
): () => void {
  const ref = collection(db, 'users', userId, 'noxProLabSnapshots');
  const q = query(ref, orderBy('createdAt', 'desc'), limit(20));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<NoxProLabSnapshot, 'id'>)
      }));
      onSnapshotsUpdate(items);
    },
    (err) => {
      console.warn('NOX Pro Lab snapshots listener error:', err);
      onError(err);
    }
  );
}

export async function saveNoxProLabSnapshot(
  userId: string,
  snapshotData: Omit<NoxProLabSnapshot, 'id'>
): Promise<string> {
  const ref = collection(db, 'users', userId, 'noxProLabSnapshots');
  const docRef = await addDoc(ref, snapshotData);
  return docRef.id;
}

export async function deleteNoxProLabSnapshot(userId: string, snapshotId: string): Promise<void> {
  const docRef = doc(db, 'users', userId, 'noxProLabSnapshots', snapshotId);
  await deleteDoc(docRef);
}

export function subscribeToCredentialAudits(
  userId: string,
  onAuditsUpdate: (audits: CredentialAuditLog[]) => void,
  onError: (error: Error) => void
): () => void {
  const ref = collection(db, 'users', userId, 'credentialAudits');
  const q = query(ref, orderBy('verifiedAt', 'desc'), limit(20));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<CredentialAuditLog, 'id'>)
      }));
      onAuditsUpdate(items);
    },
    (err) => {
      console.warn('Credential audits listener error:', err);
      onError(err);
    }
  );
}

export async function saveCredentialAuditLog(
  userId: string,
  log: Omit<CredentialAuditLog, 'id'>
): Promise<string> {
  const ref = collection(db, 'users', userId, 'credentialAudits');
  const docRef = await addDoc(ref, log);
  return docRef.id;
}

export async function deleteCredentialAuditLog(userId: string, logId: string): Promise<void> {
  const docRef = doc(db, 'users', userId, 'credentialAudits', logId);
  await deleteDoc(docRef);
}

export function subscribeToPartnerDeals(
  userId: string,
  onDealsUpdate: (deals: PartnerDealRegistration[]) => void,
  onError: (error: Error) => void
): () => void {
  const ref = collection(db, 'users', userId, 'partnerDeals');
  const q = query(ref, orderBy('submittedAt', 'desc'), limit(40));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<PartnerDealRegistration, 'id'>)
      }));
      onDealsUpdate(items);
    },
    (err) => {
      console.warn('Partner deals listener error:', err);
      onError(err);
    }
  );
}

export async function savePartnerDeal(
  userId: string,
  deal: Omit<PartnerDealRegistration, 'id'>
): Promise<string> {
  const ref = collection(db, 'users', userId, 'partnerDeals');
  const docRef = await addDoc(ref, deal);
  return docRef.id;
}

export async function extendPartnerDealWindow(
  userId: string,
  dealId: string,
  newProtectionExpiresAt: number,
  newProtectionWindowDays: number
): Promise<void> {
  const docRef = doc(db, 'users', userId, 'partnerDeals', dealId);
  await updateDoc(docRef, {
    protectionExpiresAt: newProtectionExpiresAt,
    protectionWindowDays: newProtectionWindowDays,
    status: 'EXTENDED'
  });
}

export async function deletePartnerDeal(userId: string, dealId: string): Promise<void> {
  const docRef = doc(db, 'users', userId, 'partnerDeals', dealId);
  await deleteDoc(docRef);
}

export function subscribeToFips201Audits(
  userId: string,
  onAuditsUpdate: (audits: Fips201AuditRecord[]) => void,
  onError: (error: Error) => void
): () => void {
  const ref = collection(db, 'users', userId, 'fips201Audits');
  const q = query(ref, orderBy('createdAt', 'desc'), limit(25));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<Fips201AuditRecord, 'id'>)
      }));
      onAuditsUpdate(items);
    },
    (err) => {
      console.warn('FIPS 201-3 audits listener error:', err);
      onError(err);
    }
  );
}

export async function saveFips201Audit(
  userId: string,
  record: Omit<Fips201AuditRecord, 'id'>
): Promise<string> {
  const ref = collection(db, 'users', userId, 'fips201Audits');
  const docRef = await addDoc(ref, record);
  return docRef.id;
}

export async function deleteFips201Audit(userId: string, recordId: string): Promise<void> {
  const docRef = doc(db, 'users', userId, 'fips201Audits', recordId);
  await deleteDoc(docRef);
}
