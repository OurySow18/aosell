import { z } from 'zod';

import { CUISINES, type Cuisine } from '@aosell/core/culinary/cuisines';

/** Every cuisine known to the shared culinary model, grouped by region order. */
export const cuisineOptions = CUISINES as [Cuisine, ...Cuisine[]];

export const sellerProfileSchema = z.object({
  type: z.enum(['shop', 'restaurant', 'individual']),
  brandName: z.string().min(2),
  description: z.string().min(10),
  city: z.string().min(2),
  countryCode: z.string().length(2),
  deliveryModes: z.array(z.enum(['aosell', 'seller'])).min(1),
  cuisineSpecialties: z.array(z.enum(cuisineOptions)).default([]),
});
