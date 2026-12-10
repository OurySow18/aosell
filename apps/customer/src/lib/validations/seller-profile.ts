import { z } from 'zod';

import { CUISINES, type Cuisine } from '@aosell/core/culinary/cuisines';
import { SUPPORTED_COUNTRY_CODE, findGermanCity } from '@aosell/core/places';

/** Every cuisine known to the shared culinary model, grouped by region order. */
export const cuisineOptions = CUISINES as [Cuisine, ...Cuisine[]];

export const sellerProfileSchema = z.object({
  type: z.enum(['shop', 'restaurant', 'individual']),
  brandName: z.string().min(2),
  description: z.string().min(10),
  // A city from the German big-city list (packages/core/places.ts), stored
  // with its official spelling.
  city: z
    .string()
    .min(2)
    .refine((value) => findGermanCity(value) !== null, { params: { reason: 'cityUnknown' } })
    .transform((value) => findGermanCity(value) ?? value),
  countryCode: z.literal(SUPPORTED_COUNTRY_CODE),
  deliveryModes: z.array(z.enum(['aosell', 'seller'])).min(1),
  cuisineSpecialties: z.array(z.enum(cuisineOptions)).default([]),
});
