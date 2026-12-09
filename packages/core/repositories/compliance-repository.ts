import { collectionGroup, deleteField, doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref } from 'firebase/storage';

import { COMPLIANCE_DOCUMENT_TYPES, type ComplianceDocument, type ComplianceDocumentType } from '../culinary';
import { auth, db, storage } from '../lib/firebase/config';
import { logFirestoreListenerError } from '../lib/firebase/listener-errors';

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
