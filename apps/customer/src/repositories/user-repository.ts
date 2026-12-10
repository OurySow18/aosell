import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import { ALLERGENS, DIET_TAGS, SPICE_LEVELS, type DietaryPreferences, type SpiceLevel } from '@aosell/core/culinary';
import { db } from '@aosell/core/lib/firebase/config';
import { logFirestoreListenerError } from '@aosell/core/lib/firebase/listener-errors';
import {
  createTimestamp,
  fromFirestoreAddressDoc,
  fromFirestoreUserProfileDoc,
  toFirestoreAddressDoc,
  toFirestoreUserProfileDoc,
} from '@aosell/core/lib/firebase/mappers';
import type { Address, AppUser, UserProfile } from '@/types/domain';
import type { FirestoreAddressDoc, FirestoreUserProfileDoc } from '@/types/firestore';
import { DEFAULT_CITY, DEFAULT_COUNTRY_CODE } from '@/constants/location';
import { translate, type Locale } from '@/lib/i18n';

export type UserProfileSeed = Partial<
  Pick<
    UserProfile,
    'bio' | 'city' | 'countryCode' | 'displayName' | 'firstName' | 'lastName' | 'preferredLanguage'
  >
>;

const SUPPORTED_LOCALES: Locale[] = ['en', 'fr', 'de'];

// Placeholder names are translated, so detecting "still a placeholder" can't
// compare against one hardcoded English string — it checks every locale's
// buyer/seller + member combination instead.
const PLACEHOLDER_DISPLAY_NAMES = new Set(
  SUPPORTED_LOCALES.flatMap((locale) => {
    const lastName = translate('profileScreen.placeholderLastName', {}, locale);
    return [
      // Legacy role-based defaults ("Buyer Member", "Seller Member"), still
      // stored on older accounts — kept here so they're recognised as
      // placeholders and replaced by the neutral one on next profile sync.
      `${translate('profileScreen.placeholderFirstNameBuyer', {}, locale)} ${lastName}`,
      `${translate('profileScreen.placeholderFirstNameSeller', {}, locale)} ${lastName}`,
      `${translate('profileScreen.placeholderFirstNameNeutral', {}, locale)} ${translate('profileScreen.placeholderLastNameNeutral', {}, locale)}`,
    ];
  })
);

const GENERATED_NAME_PATTERN = /^user-\d{6}$/;

// Anonymous fallback name ("user-482913") for accounts with no real name —
// e.g. Apple sign-in where the person hid their name. Never derived from the
// email, so nothing about the person leaks to other users (sellers, comment
// threads). Derived from the uid rather than random, so it's stable: the same
// account always gets the same number, on every device and after re-sync.
// It isn't an identifier and doesn't need to be unique — accounts are told
// apart by uid; two people sharing a number (1 in 900 000) only look alike.
export function generatedDisplayName(uid: string) {
  let hash = 0;
  for (let index = 0; index < uid.length; index += 1) {
    hash = (hash * 31 + uid.charCodeAt(index)) >>> 0;
  }
  return `user-${100000 + (hash % 900000)}`;
}

export function isPlaceholderDisplayName(value?: string) {
  return !value || PLACEHOLDER_DISPLAY_NAMES.has(value) || GENERATED_NAME_PATTERN.test(value);
}

function buildDefaultProfile(user: AppUser, seed: UserProfileSeed = {}): UserProfile {
  // Real name when we have one (sign-up form, Google, Apple), otherwise the
  // anonymous generated name — never a role label like "Buyer Member".
  const firstName = seed.firstName?.trim() || generatedDisplayName(user.id);
  const lastName = seed.firstName?.trim() ? seed.lastName?.trim() || '' : '';
  const displayName = seed.displayName?.trim() || `${firstName} ${lastName}`.trim();
  return {
    userId: user.id,
    firstName,
    lastName,
    displayName,
    bio: seed.bio,
    countryCode: seed.countryCode?.trim() || DEFAULT_COUNTRY_CODE,
    city: seed.city?.trim() || DEFAULT_CITY,
    preferredLanguage: seed.preferredLanguage,
    addresses: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function buildMergedProfile(user: AppUser, current: UserProfile, seed: UserProfileSeed): UserProfile {
  const fallback = buildDefaultProfile(user, seed);
  const shouldHydrateIdentity =
    isPlaceholderDisplayName(current.displayName) ||
    (!current.firstName.trim() && !current.lastName.trim());

  return {
    ...current,
    firstName: shouldHydrateIdentity ? fallback.firstName : current.firstName,
    lastName: shouldHydrateIdentity ? fallback.lastName : current.lastName,
    displayName: shouldHydrateIdentity ? fallback.displayName : current.displayName,
    bio: current.bio || seed.bio,
    city: current.city || seed.city || fallback.city,
    countryCode: current.countryCode || seed.countryCode || fallback.countryCode,
    preferredLanguage: current.preferredLanguage ?? seed.preferredLanguage,
    updatedAt: new Date().toISOString(),
  };
}

export const UserRepository = {
  async ensureProfile(user: AppUser, seed: UserProfileSeed = {}) {
    const ref = doc(db, 'user_profiles', user.id);
    const snapshot = await getDoc(ref);

    if (snapshot.exists()) {
      const profile = fromFirestoreUserProfileDoc(snapshot.data() as FirestoreUserProfileDoc, []);
      const hasPlaceholderName = isPlaceholderDisplayName(profile.displayName);
      // Older placeholders ("Buyer Member", "aosell Mitglied") are migrated
      // to the anonymous generated name, once, even with nothing to seed.
      const needsMigration = hasPlaceholderName && profile.displayName !== generatedDisplayName(user.id);
      const onlyNameSeed = Object.keys(seed).every((key) => key === 'firstName' || key === 'lastName');

      if (Object.keys(seed).length === 0 && !needsMigration) {
        return profile;
      }
      // A provider name never overwrites a name the person already has —
      // skip the write entirely instead of rewriting the same profile.
      if (onlyNameSeed && !hasPlaceholderName) {
        return profile;
      }

      const nextProfile = buildMergedProfile(user, profile, seed);
      await setDoc(ref, toFirestoreUserProfileDoc(nextProfile), { merge: true });
      return nextProfile;
    }

    const profile = buildDefaultProfile(user, seed);
    await setDoc(ref, toFirestoreUserProfileDoc(profile));
    return profile;
  },

  subscribeProfile(userId: string, onChange: (profile: UserProfile | null) => void) {
    return onSnapshot(
      doc(db, 'user_profiles', userId),
      (snapshot) => {
        if (!snapshot.exists()) {
          onChange(null);
          return;
        }

        onChange(fromFirestoreUserProfileDoc(snapshot.data() as FirestoreUserProfileDoc, []));
      },
      (error) => {
        logFirestoreListenerError('user.profile', error);
        onChange(null);
      }
    );
  },

  subscribeAddresses(userId: string, onChange: (addresses: Address[]) => void) {
    return onSnapshot(
      query(collection(db, 'user_profiles', userId, 'addresses'), orderBy('updatedAt', 'desc')),
      (snapshot) => {
        onChange(
          snapshot.docs.map((item) =>
            fromFirestoreAddressDoc(item.id, item.data() as FirestoreAddressDoc)
          )
        );
      },
      (error) => {
        logFirestoreListenerError('user.addresses', error);
        onChange([]);
      }
    );
  },

  // Only the identity fields a person edits themselves — not city/country/bio,
  // which are set elsewhere (onboarding, addresses). avatarUrl uses
  // deleteField() rather than omission when cleared: updateDoc only touches
  // the keys given here, so an omitted key is left as-is, not removed.
  async updateProfile(userId: string, input: { displayName: string; avatarUrl?: string }) {
    await updateDoc(doc(db, 'user_profiles', userId), {
      displayName: input.displayName,
      avatarUrl: input.avatarUrl ?? deleteField(),
      updatedAt: createTimestamp(),
    });
  },

  async addAddress(
    userId: string,
    address: Omit<Address, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Address> {
    const ref = doc(collection(db, 'user_profiles', userId, 'addresses'));
    const nextAddress: Address = {
      ...address,
      id: ref.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await setDoc(ref, toFirestoreAddressDoc(nextAddress, userId));
    return nextAddress;
  },
};

// Allergies are health data (GDPR Art. 9): they live in a private document
// only the owner can read (see firestore.rules), never on the public
// user_profiles document that other signed-in users can read.
function dietaryRef(userId: string) {
  return doc(db, 'user_profiles', userId, 'private', 'dietary');
}

function parseDietaryPreferences(data: Record<string, unknown>): DietaryPreferences {
  const avoid = Array.isArray(data.avoidAllergens) ? data.avoidAllergens : [];
  const diets = Array.isArray(data.requiredDiets) ? data.requiredDiets : [];
  const spice = data.maxSpiceLevel;
  return {
    avoidAllergens: ALLERGENS.filter((allergen) => avoid.includes(allergen)),
    requiredDiets: DIET_TAGS.filter((diet) => diets.includes(diet)),
    ...(typeof spice === 'number' && SPICE_LEVELS.includes(spice as SpiceLevel) && { maxSpiceLevel: spice as SpiceLevel }),
  };
}

export const DietaryRepository = {
  subscribe(userId: string, onChange: (preferences: DietaryPreferences | null) => void) {
    return onSnapshot(
      dietaryRef(userId),
      (snapshot) => onChange(snapshot.exists() ? parseDietaryPreferences(snapshot.data()) : null),
      (error) => {
        logFirestoreListenerError('user.dietary', error);
        onChange(null);
      }
    );
  },

  async save(userId: string, preferences: DietaryPreferences) {
    await setDoc(dietaryRef(userId), {
      avoidAllergens: preferences.avoidAllergens,
      requiredDiets: preferences.requiredDiets,
      ...(preferences.maxSpiceLevel !== undefined && { maxSpiceLevel: preferences.maxSpiceLevel }),
      updatedAt: createTimestamp(),
    });
  },

  async clear(userId: string) {
    await deleteDoc(dietaryRef(userId));
  },
};
