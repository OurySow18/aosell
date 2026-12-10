import { Timestamp, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import { db } from '../lib/firebase/config';
import { logFirestoreListenerError } from '../lib/firebase/listener-errors';
import type { ContentReport, ReportDecision, ReportReason, ReportTargetType } from '../legal';

// Notices of illegal content (Digital Services Act Art. 16) and the admin's
// decision on each (Art. 17). Anyone can file one — signed out too, with an
// e-mail. Only admins read them. The Cloud Functions confirm receipt and tell
// the reporter and the content owner what was decided.

export type ReportInput = {
  targetType: ReportTargetType;
  targetId: string;
  parentId?: string;
  sellerId?: string;
  reason: ReportReason;
  explanation: string;
  reporterUserId?: string;
  reporterName?: string;
  reporterEmail?: string;
};

function toIso(value: unknown) {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function fromDoc(id: string, data: Record<string, unknown>): ContentReport {
  const decision = data.decision as (Omit<ReportDecision, 'decidedAt'> & { decidedAt: unknown }) | undefined;
  return {
    ...(data as unknown as ContentReport),
    id,
    createdAt: toIso(data.createdAt),
    decision: decision ? { ...decision, decidedAt: toIso(decision.decidedAt) } : undefined,
  };
}

export const ReportRepository = {
  async create(input: ReportInput) {
    const ref = doc(collection(db, 'reports'));
    const optional = (key: keyof ReportInput) => (input[key] ? { [key]: String(input[key]).trim() } : {});
    await setDoc(ref, {
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
      explanation: input.explanation.trim(),
      ...optional('parentId'),
      ...optional('sellerId'),
      ...optional('reporterUserId'),
      ...optional('reporterName'),
      ...optional('reporterEmail'),
      goodFaith: true,
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  /** Admin only. Newest first. */
  subscribeAll(onChange: (reports: ContentReport[]) => void) {
    return onSnapshot(
      query(collection(db, 'reports'), orderBy('createdAt', 'desc')),
      (snapshot) => onChange(snapshot.docs.map((item) => fromDoc(item.id, item.data()))),
      (error) => {
        logFirestoreListenerError('reports.all', error);
        onChange([]);
      }
    );
  },

  /**
   * Admin only. 'removed' takes the content down first: posts and comments are
   * deleted, items are hidden; a shop is never removed here (suspending a seller
   * is a separate, manual step). Then the decision is stored, which triggers
   * the e-mails and notifications.
   */
  async decide(report: ContentReport, action: ReportDecision['action'], statement: string, adminUserId: string) {
    if (action === 'removed') {
      if (report.targetType === 'post') await deleteDoc(doc(db, 'posts', report.targetId));
      if (report.targetType === 'comment' && report.parentId) await deleteDoc(doc(db, 'posts', report.parentId, 'comments', report.targetId));
      if (report.targetType === 'listing') await updateDoc(doc(db, 'listings', report.targetId), { status: 'hidden', updatedAt: serverTimestamp() });
    }
    await updateDoc(doc(db, 'reports', report.id), {
      status: action === 'removed' ? 'actioned' : 'dismissed',
      decision: { action, statement: statement.trim(), decidedAt: serverTimestamp(), decidedByUserId: adminUserId },
    });
  },
};
