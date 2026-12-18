import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { storage } from '@aosell/core/lib/firebase/config';
import type { ListingMedia } from '@/types/domain';

/** Photos of a dish or product: at most this many, the first is the cover. */
export const MAX_LISTING_PHOTOS = 6;

const MAX_WIDTH = 1600;
const COMPRESSION = 0.8;

export type PickedPhoto = { uri: string; width: number; height: number };

/**
 * Lets the seller pick photos from the library, resized and compressed so
 * they upload quickly. Returns [] when cancelled; throws 'permission' when
 * the library is not allowed.
 */
export async function pickListingPhotos(limit: number): Promise<PickedPhoto[]> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error('permission');

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    quality: 1,
  });
  if (result.canceled) return [];

  const photos: PickedPhoto[] = [];
  for (const asset of result.assets.slice(0, limit)) {
    const resize = asset.width > MAX_WIDTH ? [{ resize: { width: MAX_WIDTH } }] : [];
    const out = await ImageManipulator.manipulateAsync(asset.uri, resize, {
      compress: COMPRESSION,
      format: ImageManipulator.SaveFormat.JPEG,
    });
    photos.push({ uri: out.uri, width: out.width, height: out.height });
  }
  return photos;
}

/**
 * Uploads one photo to listing-media/{listingId}/images/ (storage.rules: the
 * listing must already exist and belong to the seller).
 */
export async function uploadListingPhoto(listingId: string, photo: PickedPhoto, sortOrder: number, altText: string): Promise<ListingMedia> {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const blob = await (await fetch(photo.uri)).blob();
  const storageRef = ref(storage, `listing-media/${listingId}/images/${id}.jpg`);
  // Each upload has its own file name and is never overwritten: cache for a year.
  await uploadBytes(storageRef, blob, { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000, immutable' });
  return {
    id,
    type: 'image',
    url: await getDownloadURL(storageRef),
    altText,
    width: photo.width,
    height: photo.height,
    sortOrder,
  };
}
