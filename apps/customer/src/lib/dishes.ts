import type { Cuisine, Dish } from '@/types/domain';
import { slugifyName } from '@aosell/core/slug';

/** The name part of a slug; the full, unique slug comes from @aosell/core/slug. */
export function slugifyDishName(name: string): string {
  return slugifyName(name);
}

export function filterDishesByCuisines(dishes: Dish[], cuisines: Cuisine[]): Dish[] {
  if (!cuisines.length) {
    return [];
  }

  return dishes.filter((dish) => cuisines.includes(dish.cuisine));
}
