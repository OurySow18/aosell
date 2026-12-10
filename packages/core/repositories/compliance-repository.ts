import { collection, collectionGroup, deleteDoc, deleteField, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import {
  COMPLIANCE_DOCUMENT_TYPES,
  stripUndefined,
  type ComplianceDocument,
  type ComplianceDocumentType,
} from '../culinary';
import { auth, db, storage } from '../lib/firebase/config';
import { logFirestoreListenerError } from '../lib/firebase/listener-errors';

export type ComplianceSubmission = {
  type: ComplianceDocumentType;
  issuedAt?: string;
  refreshedAt?: string;
  expiresAt?: string;
  reference?: string;
  /** Picked file to upload (image or PDF); omit to keep the current one. */
  file?: { uri: string; name: string; mimeType: string };
};

function complianceCollection(sellerId: string) {
  return collection(db, 'seller_profiles', sellerId, 'compliance');
}

function parseDocument(data: Record<string, unknown>): ComplianceDocument | null {
  const type = data.type as ComplianceDocumentType;
  if (!COMPLIANCE_DOCUMENT_TYPES.includes(type)) return null;
  return data as unknown as ComplianceDocument;
}

// Proof documents for cooks — private to the owner and admins (see
// firestore.rules / storage.rules). Every save goes back to 'submitted' so an
// admin re-checks what changed.
export const ComplianceRepository = {
  subscribe(sellerId: string, onChange: (documents: ComplianceDocument[]) => void) {
    return onSnapshot(
      complianceCollection(sellerId),
      (snapshot) => onChange(snapshot.docs.map((item) => parseDocument(item.data())).filter((item): item is ComplianceDocument => item !== null)),
      (error) => {
        logFirestoreListenerError('seller.compliance', error);
        onChange([]);
      }
    );
  },

  async submit(sellerId: string, ownerUserId: string, input: ComplianceSubmission, current?: ComplianceDocument) {
    let filePath = current?.filePath;
    let fileName = current?.fileName;
    if (input.file) {
      const response = await fetch(input.file.uri);
      const blob = await response.blob();
      const safeName = input.file.name.replace(/[^\w.-]+/g, '_').slice(-80) || 'document';
      filePath = `compliance/${ownerUserId}/${input.type}/${Date.now()}-${safeName}`;
      fileName = input.file.name;
      await uploadBytes(ref(storage, filePath), blob, { contentType: input.file.mimeType, cacheControl: 'private, max-age=0' });
    }

    const document: ComplianceDocument = {
      type: input.type,
      sellerId,
      status: 'submitted',
      issuedAt: input.issuedAt,
      refreshedAt: input.refreshedAt,
      expiresAt: input.expiresAt,
      reference: input.reference,
      filePath,
      fileName,
      submittedAt: new Date().toISOString(),
    };
    // Full overwrite (no merge): drops any earlier verification fields, which
    // the owner may not write anyway.
    await setDoc(doc(complianceCollection(sellerId), input.type), stripUndefined(document));
    return document;
  },

  async remove(sellerId: string, type: ComplianceDocumentType) {
    await deleteDoc(doc(complianceCollection(sellerId), type));
  },

  async fileUrl(filePath: string) {
    return getDownloadURL(ref(storage, filePath));
  },
};

// Admin review of cook proof documents (seller_profiles/{id}/compliance/*).
// Only admins can verify or reject — see firestore.rules.
export const ComplianceAdminRepository = {
  /** Every proof document of every seller (small volume, unfiltered collection-group read). */
  subscribeAll(onChange: (documents: ComplianceDocument[]) => void) {
    return onSnapshot(
      collectionGroup(db, 'compliance'),
      (snapshot) => {
        onChange(
          snapshot.docs
            .map((item) => item.data() as ComplianceDocument)
            .filter((item) => COMPLIANCE_DOCUMENT_TYPES.includes(item.type) && typeof item.sellerId === 'string')
        );
      },
      (error) => {
        logFirestoreListenerError('compliance.all', error);
        onChange([]);
      }
    );
  },

  async verify(sellerId: string, type: ComplianceDocumentType) {
    await updateDoc(doc(db, 'seller_profiles', sellerId, 'compliance', type), {
      status: 'verified',
      verifiedAt: new Date().toISOString(),
      verifiedByUserId: auth.currentUser?.uid ?? 'admin',
      rejectionReason: deleteField(),
    });
  },

  async reject(sellerId: string, type: ComplianceDocumentType, reason: string) {
    await updateDoc(doc(db, 'seller_profiles', sellerId, 'compliance', type), {
      status: 'rejected',
      rejectionReason: reason,
      verifiedAt: deleteField(),
      verifiedByUserId: auth.currentUser?.uid ?? 'admin',
    });
  },

  fileUrl(filePath: string) {
    return getDownloadURL(ref(storage, filePath));
  },
};
