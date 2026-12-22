import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { fulfilmentTotals, sellerOffersPickup } from '@aosell/core/fulfilment';
import { validateCartSlot } from '@aosell/core/preorder';
import { listingHasWithdrawalRight, sellerTraderStatus } from '@aosell/core/legal';
import { TERMS_LAST_UPDATED } from '@/lib/legal/terms';
import type {
  Address,
  AppUser,
  Cart,
  Condiment,
  Cuisine,
  DeliveryMode,
  Dish,
  Listing,
  ListingCondimentEntry,
  ListingStatus,
  Notification,
  Order,
  OrderFulfilment,
  OrderSlot,
  OrderStatus,
  Post,
  PostComment,
  PostLinkTarget,
  PostMediaType,
  SellerProfile,
  SellerType,
  UserProfile,
} from '@/types/domain';
import type { BusinessInfo } from '@aosell/core/business';
import type { ProductDetails } from '@aosell/core/product';
import type { ShopProfile } from '@aosell/core/shop';
import { selectionAllergens, sortAllergens, type ListingAvailability, type OptionGroup, type ComplianceDocument, type CookProfile, type DietaryPreferences, type RestaurantProfile, type FoodDetails, type SelectedOption } from '@aosell/core/culinary';
import { ComplianceRepository, type ComplianceSubmission } from '@aosell/core/repositories/compliance-repository';
import { useLocale } from '@/hooks/use-locale';
import { AuthRepository, type ProviderName } from '@/repositories/auth-repository';
import { CartRepository } from '@/repositories/cart-repository';
import { CondimentRepository } from '@/repositories/condiment-repository';
import { DishRepository } from '@/repositories/dish-repository';
import { FollowRepository } from '@/repositories/follow-repository';
import { ListingRepository } from '@/repositories/listing-repository';
import { NotificationRepository } from '@aosell/core/repositories/notification-repository';
import { OrderRepository } from '@aosell/core/repositories/order-repository';
import { PostRepository } from '@/repositories/post-repository';
import { SellerRepository } from '@aosell/core/repositories/seller-repository';
import { DietaryRepository, isPlaceholderDisplayName, UserProfileSeed, UserRepository } from '@/repositories/user-repository';
import { demoCondiments, demoDishes, demoListings, demoPosts, demoSellers } from '@/services/mock-data';
import { translate } from '@/lib/i18n';
import { isSellerPublic } from '@/lib/seller-types';
import { getNextStatuses } from '@/lib/utils/order';
import { cartLineKey, computeCartTotals, resolveAddManyToCart, resolveAddToCart, resolvePromoCode, type AddToCartDecision } from '@/lib/cart';
import { resolveCondimentEntries } from '@/lib/condiments';
import { searchListings as filterListings, type ListingSearchFilters } from '@/lib/search';
import { DEFAULT_CITY, DEFAULT_COUNTRY_CODE } from '@/constants/location';

type DishSelection =
  | { kind: 'none' }
  | { kind: 'existing'; dishId: string }
  | { kind: 'new'; cuisine: Cuisine; name: string; description: string; imageUrl?: string };

function orderLineAllergens(listing: Listing | undefined, selectedOptions: SelectedOption[] = []) {
  if (!listing?.food) return undefined;
  return sortAllergens([...listing.food.allergens, ...selectionAllergens(listing.options ?? [], selectedOptions)]);
}

type SaveListingInput = {
  id?: string;
  inventory?: Listing['inventory'];
  media?: Listing['media'];
  title: string;
  description: string;
  amountCents: number;
  type: Listing['type'];
  deliveryMode: DeliveryMode;
  city: string;
  countryCode: string;
  status: ListingStatus;
  tags: string[];
  categories: string[];
  hasVideo: boolean;
  dishSelection: DishSelection;
  condimentInputs: string[];
  /** Allergen & ingredient declaration — required for food listings. */
  food?: FoodDetails;
  options?: OptionGroup[];
  availability?: ListingAvailability;
  product?: ProductDetails;
};

type CreateSellerProfileInput = {
  type: SellerType;
  brandName: string;
  description: string;
  city: string;
  countryCode: string;
  deliveryModes: DeliveryMode[];
  cuisineSpecialties: Cuisine[];
};

type AddToCartResult = {
  ok: boolean;
  requiresReplace: boolean;
  requiresAuth?: boolean;
};

type SignInInput = {
  email: string;
  password: string;
};

type SignUpInput = SignInInput & {
  firstName: string;
  lastName: string;
  role: 'buyer' | 'seller';
};

type AosellContextValue = {
  authReady: boolean;
  /** True once sellers and public listings came from Firestore (not the demo fallback set at start). */
  catalogReady: boolean;
  currentUser: AppUser | null;
  userProfile: UserProfile | null;
  addresses: Address[];
  sellers: SellerProfile[];
  currentSellerProfile: SellerProfile | null;
  listings: Listing[];
  dishes: Dish[];
  condiments: Condiment[];
  feedPosts: Post[];
  /** True once the live feed has answered (before that, feedPosts holds demo posts). */
  feedReady: boolean;
  cart: Cart | null;
  orders: Order[];
  notifications: Notification[];
  signIn: (input: SignInInput) => Promise<AppUser | null>;
  signUp: (input: SignUpInput) => Promise<AppUser | null>;
  signInWithApple: (role: Extract<AppUser['role'], 'buyer' | 'seller'>) => Promise<AppUser | null>;
  signInWithGoogle: (role: Extract<AppUser['role'], 'buyer' | 'seller'>) => Promise<AppUser | null>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateUserProfile: (input: { displayName: string; avatarUrl?: string }) => Promise<void>;
  /** Private allergies/diets of the signed-in user (null = none saved). */
  dietaryPreferences: DietaryPreferences | null;
  saveDietaryPreferences: (preferences: DietaryPreferences | null) => Promise<void>;
  createSellerProfile: (input: CreateSellerProfileInput) => Promise<SellerProfile | null>;
  ensureSellerProfile: () => Promise<SellerProfile | null>;
  setSellerOpen: (isOpen: boolean) => Promise<void>;
  saveCookProfile: (cook: CookProfile) => Promise<void>;
  addCuisineSpecialties: (cuisines: Cuisine[]) => Promise<void>;
  saveRestaurantProfile: (restaurant: RestaurantProfile) => Promise<void>;
  saveBusinessInfo: (business: BusinessInfo) => Promise<void>;
  saveShopProfile: (shop: ShopProfile) => Promise<void>;
  /** Proof documents of the current seller (private to them and admins). */
  complianceDocuments: ComplianceDocument[];
  submitComplianceDocument: (input: ComplianceSubmission) => Promise<void>;
  saveListing: (input: SaveListingInput) => Promise<Listing | null>;
  setListingMedia: (listing: Listing, media: Listing['media']) => Promise<Listing>;
  getListingById: (id: string) => Listing | undefined;
  getSellerById: (id: string) => SellerProfile | undefined;
  getDishById: (id: string) => Dish | undefined;
  getPostById: (id: string) => Post | undefined;
  searchListings: (filters: ListingSearchFilters) => Listing[];
  generatePostId: () => string;
  createPost: (
    sellerProfile: SellerProfile,
    input: {
      postId?: string;
      mediaType: PostMediaType;
      mediaUrl?: string;
      mediaWidth?: number;
      mediaHeight?: number;
      mediaDurationSeconds?: number;
      caption: string;
      linkTarget?: PostLinkTarget;
      mediaProcessingStatus?: Post['mediaProcessingStatus'];
    }
  ) => Promise<Post | null>;
  toggleLike: (postId: string, liked: boolean) => Promise<void>;
  addPostComment: (postId: string, body: string, reply?: { parentId: string; replyToName?: string }) => Promise<PostComment | null>;
  editPost: (postId: string, input: { caption: string; linkTarget?: PostLinkTarget }) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  addToCart: (listingId: string, forceReplace?: boolean, selectedOptions?: SelectedOption[]) => Promise<AddToCartResult>;
  /** Several lines from one shop in one go (ingredients of a dish). */
  addManyToCart: (entries: { listingId: string; selectedOptions?: SelectedOption[] }[], forceReplace?: boolean) => Promise<AddToCartResult>;
  /** `lineKey` from cartLineKey(item): the same listing with other options is another line. */
  updateCartQuantity: (lineKey: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  applyPromoCode: (code: string) => Promise<{ ok: boolean }>;
  followedSellerIds: string[];
  toggleFollow: (sellerId: string, following: boolean) => Promise<void>;
  addAddress: (address: Omit<Address, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Address | null>;
  /** addressId is the delivery address, or the buyer's contact details for a pickup. */
  /** slot: the pre-order window; none = as soon as possible (see preorder.ts). */
  placeOrder: (addressId: string, fulfilment?: OrderFulfilment, slot?: OrderSlot) => Promise<Order | null>;
  advanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
  /** Withdrawal button (§ 356a BGB). */
  withdrawFromOrder: (orderId: string, input: { itemIds: string[]; name: string; email: string; message?: string }) => Promise<Order | null>;
  getOrderById: (orderId: string) => Order | undefined;
  markNotificationRead: (notificationId: string) => Promise<void>;
};

const AosellContext = createContext<AosellContextValue | undefined>(undefined);

// Only real names become a profile seed — an empty one would make
// ensureProfile rewrite the profile on every app start for nothing.
function nameSeed(name: ProviderName): UserProfileSeed {
  const firstName = name.firstName?.trim();
  if (!firstName) {
    return {};
  }
  const lastName = name.lastName?.trim();
  return lastName ? { firstName, lastName } : { firstName };
}

function mergeById<T extends { id: string }>(...groups: T[][]) {
  const registry = new Map<string, T>();

  for (const group of groups) {
    for (const item of group) {
      registry.set(item.id, item);
    }
  }

  return Array.from(registry.values()).sort((left, right) =>
    'createdAt' in left && 'createdAt' in right
      ? String(right.createdAt).localeCompare(String(left.createdAt))
      : 0
  );
}

export function AosellProvider({ children }: { children: ReactNode }) {
  const { locale } = useLocale();
  const [authReady, setAuthReady] = useState(false);
  const [sellersLoaded, setSellersLoaded] = useState(false);
  const [listingsLoaded, setListingsLoaded] = useState(false);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [dietaryPreferences, setDietaryPreferences] = useState<DietaryPreferences | null>(null);
  const [complianceDocuments, setComplianceDocuments] = useState<ComplianceDocument[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [sellers, setSellers] = useState<SellerProfile[]>(demoSellers);
  const [currentSellerProfile, setCurrentSellerProfile] = useState<SellerProfile | null>(null);
  const [publicListings, setPublicListings] = useState<Listing[]>(
    demoListings.filter((listing) => listing.status === 'active')
  );
  const [ownedListings, setOwnedListings] = useState<Listing[]>([]);
  const [dishes, setDishes] = useState<Dish[]>(demoDishes);
  const [condiments, setCondiments] = useState<Condiment[]>(demoCondiments);
  const [feedPosts, setFeedPosts] = useState<Post[]>(demoPosts);
  const [feedReady, setFeedReady] = useState(false);
  const [cart, setCart] = useState<Cart | null>(null);
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [followedSellerIds, setFollowedSellerIds] = useState<string[]>([]);

  // Restaurants and shops waiting for admin approval (or rejected) stay out of
  // every buyer-facing surface; their owner still sees their own content.
  const sellerVisibility = new Map(sellers.map((seller) => [seller.id, isSellerPublic(seller)]));
  const isSellerIdVisible = (sellerId: string) =>
    sellerId === currentSellerProfile?.id || sellerVisibility.get(sellerId) !== false;
  const listings = mergeById(
    publicListings.filter((listing) => isSellerIdVisible(listing.sellerId)),
    ownedListings
  );
  const visibleFeedPosts = feedPosts.filter((post) => isSellerIdVisible(post.sellerId));
  const orders = mergeById(buyerOrders, sellerOrders);

  useEffect(() => {
    const unsubscribeAuth = AuthRepository.subscribe(
      (user) => {
        setCurrentUser(user);

        if (!user) {
          setUserProfile(null);
          setAddresses([]);
          setCurrentSellerProfile(null);
          setOwnedListings([]);
          setCart(null);
          setBuyerOrders([]);
          setSellerOrders([]);
          setNotifications([]);
          setFollowedSellerIds([]);
        }
      },
      () => {
        setAuthReady(true);
      }
    );

    const unsubscribeSellers = SellerRepository.subscribeAll((next) => {
      setSellers(next);
      setSellersLoaded(true);
    }, demoSellers);
    const unsubscribeListings = ListingRepository.subscribePublicActive((next) => {
      setPublicListings(next);
      setListingsLoaded(true);
    });
    const unsubscribeDishes = DishRepository.subscribeCatalog(setDishes);
    const unsubscribeCondiments = CondimentRepository.subscribeCatalog(setCondiments);
    const unsubscribePosts = PostRepository.subscribeFeed((next) => {
      setFeedPosts(next);
      setFeedReady(true);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeSellers();
      unsubscribeListings();
      unsubscribeDishes();
      unsubscribeCondiments();
      unsubscribePosts();
    };
  }, []);

  useEffect(() => {
    if (!currentUser) {
      // Health data must not outlive the session on a shared device.
      setDietaryPreferences(null);
      return;
    }

    let isActive = true;

    // On app start, an account still on a placeholder name picks up its real
    // name from the signed-in Google/Apple session, if there is one.
    UserRepository.ensureProfile(currentUser, nameSeed(AuthRepository.currentProviderName()))
      .then((profile) => {
        if (isActive) {
          setUserProfile((current) => current ?? profile);
        }
      })
      .catch(() => undefined);

    const unsubscribeProfile = UserRepository.subscribeProfile(currentUser.id, setUserProfile);
    const unsubscribeAddresses = UserRepository.subscribeAddresses(currentUser.id, setAddresses);
    const unsubscribeDietary = DietaryRepository.subscribe(currentUser.id, setDietaryPreferences);
    const unsubscribeCart = CartRepository.subscribeCurrent(currentUser.id, setCart);
    const unsubscribeBuyerOrders = OrderRepository.subscribeForBuyer(currentUser.id, setBuyerOrders);
    const unsubscribeNotifications = NotificationRepository.subscribeForUser(
      currentUser.id,
      setNotifications
    );
    const unsubscribeOwnedSeller = SellerRepository.subscribeOwned(
      currentUser.id,
      setCurrentSellerProfile
    );
    const unsubscribeFollows = FollowRepository.subscribeFollowedSellerIds(currentUser.id, setFollowedSellerIds);

    return () => {
      isActive = false;
      unsubscribeProfile();
      unsubscribeAddresses();
      unsubscribeDietary();
      unsubscribeCart();
      unsubscribeBuyerOrders();
      unsubscribeNotifications();
      unsubscribeOwnedSeller();
      unsubscribeFollows();
    };
  }, [currentUser?.id]);

  // Every seller has proof documents; which ones depends on the type (requiredComplianceFor).
  const complianceSellerId = currentSellerProfile?.id;
  useEffect(() => {
    if (!complianceSellerId) {
      setComplianceDocuments([]);
      return;
    }
    return ComplianceRepository.subscribe(complianceSellerId, setComplianceDocuments);
  }, [complianceSellerId]);

  // Re-translates a still-default display name ("Buyer Member" / "Membre
  // Acheteur" / ...) when the user switches app language, since that text is
  // a stored value, not a live translation key, and won't update on its own.
  // Deliberately keyed on `locale` alone (not currentUser/userProfile) so it
  // only fires on an actual language switch, not on every profile update.
  useEffect(() => {
    if (!currentUser || !userProfile || !isPlaceholderDisplayName(userProfile.displayName)) {
      return;
    }

    UserRepository.ensureProfile(currentUser, { preferredLanguage: locale })
      .then((profile) => setUserProfile(profile))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  useEffect(() => {
    if (!currentSellerProfile) {
      setOwnedListings([]);
      setSellerOrders([]);
      return;
    }

    const unsubscribeListings = ListingRepository.subscribeBySeller(
      currentSellerProfile.id,
      setOwnedListings
    );
    const unsubscribeOrders = OrderRepository.subscribeForSeller(
      currentSellerProfile.id,
      setSellerOrders
    );

    return () => {
      unsubscribeListings();
      unsubscribeOrders();
    };
  }, [currentSellerProfile?.id]);

  useEffect(() => {
    setUserProfile((current) => (current ? { ...current, addresses } : current));
  }, [addresses, userProfile?.userId]);

  async function signIn(input: SignInInput) {
    const user = await AuthRepository.signIn(input);
    await UserRepository.ensureProfile(user);
    setCurrentUser(user);
    return user;
  }

  async function signUp(input: SignUpInput) {
    const user = await AuthRepository.signUp({
      email: input.email,
      password: input.password,
      role: input.role,
    });
    const profileSeed: UserProfileSeed = {
      firstName: input.firstName,
      lastName: input.lastName,
      displayName: `${input.firstName.trim()} ${input.lastName.trim()}`.trim(),
      city: DEFAULT_CITY,
      countryCode: DEFAULT_COUNTRY_CODE,
    };

    await UserRepository.ensureProfile(user, profileSeed);
    setCurrentUser(user);
    return user;
  }

  async function signInWithApple(role: Extract<AppUser['role'], 'buyer' | 'seller'>) {
    const { user, providerName } = await AuthRepository.signInWithApple(role);
    await UserRepository.ensureProfile(user, nameSeed(providerName));
    setCurrentUser(user);
    return user;
  }

  async function signInWithGoogle(role: Extract<AppUser['role'], 'buyer' | 'seller'>) {
    const { user, providerName } = await AuthRepository.signInWithGoogle(role);
    await UserRepository.ensureProfile(user, nameSeed(providerName));
    setCurrentUser(user);
    return user;
  }

  async function logout() {
    await AuthRepository.signOut();
    setCurrentUser(null);
    setCurrentSellerProfile(null);
    setCart(null);
  }

  async function deleteAccount() {
    await AuthRepository.deleteAccount();
    setCurrentUser(null);
    setCurrentSellerProfile(null);
    setCart(null);
  }

  async function updateUserProfile(input: { displayName: string; avatarUrl?: string }) {
    if (!currentUser) {
      return;
    }
    await UserRepository.updateProfile(currentUser.id, input);
    setUserProfile((current) => (current ? { ...current, displayName: input.displayName, avatarUrl: input.avatarUrl } : current));
  }

  async function saveDietaryPreferences(preferences: DietaryPreferences | null) {
    if (!currentUser) {
      return;
    }
    const isEmpty = !preferences || (!preferences.avoidAllergens.length && !preferences.requiredDiets.length && preferences.maxSpiceLevel === undefined);
    if (isEmpty) {
      await DietaryRepository.clear(currentUser.id);
      setDietaryPreferences(null);
      return;
    }
    await DietaryRepository.save(currentUser.id, preferences);
    setDietaryPreferences(preferences);
  }

  async function createSellerProfile(input: CreateSellerProfileInput) {
    if (!currentUser) {
      return null;
    }

    // One account = one seller profile: someone who already posts as an
    // individual upgrades that same profile instead of getting a second one.
    const profile = currentSellerProfile
      ? await SellerRepository.applyAsBusiness(currentSellerProfile, input)
      : await SellerRepository.create(currentUser, input);
    setCurrentSellerProfile(profile);
    setSellers((current) => mergeById(current, [profile]));
    return profile;
  }

  // Lazily creates a lightweight "individual" seller profile the first time
  // someone publishes anything — nobody has to go through the full
  // restaurant/shop onboarding form just to share a home-cooked dish.
  async function ensureSellerProfile(): Promise<SellerProfile | null> {
    if (currentSellerProfile) {
      return currentSellerProfile;
    }

    if (!currentUser) {
      return null;
    }

    return createSellerProfile({
      type: 'individual',
      brandName: userProfile?.displayName?.trim() || translate('sellerOnboarding.defaultBrandName'),
      description: translate('sellerOnboarding.defaultIndividualDescription'),
      city: userProfile?.city || DEFAULT_CITY,
      countryCode: userProfile?.countryCode || DEFAULT_COUNTRY_CODE,
      deliveryModes: ['aosell'],
      cuisineSpecialties: [],
    });
  }

  async function setSellerOpen(isOpen: boolean) {
    if (!currentSellerProfile) {
      return;
    }

    await SellerRepository.setOpenStatus(currentSellerProfile.id, isOpen);
    setCurrentSellerProfile((current) => (current ? { ...current, isOpen } : current));
    setSellers((current) => current.map((seller) => (seller.id === currentSellerProfile.id ? { ...seller, isOpen } : seller)));
  }

  async function saveCookProfile(cook: CookProfile) {
    if (!currentSellerProfile) {
      return;
    }
    await SellerRepository.updateCook(currentSellerProfile.id, cook);
    const apply = (seller: SellerProfile) => ({ ...seller, cook, cuisineSpecialties: cook.cuisines });
    setCurrentSellerProfile((current) => (current ? apply(current) : current));
    setSellers((current) => current.map((seller) => (seller.id === currentSellerProfile.id ? apply(seller) : seller)));
  }

  async function addCuisineSpecialties(cuisines: Cuisine[]) {
    const seller = currentSellerProfile;
    const added = cuisines.filter((cuisine) => !seller?.cuisineSpecialties.includes(cuisine));
    if (!seller || !added.length) {
      return;
    }
    await SellerRepository.addCuisineSpecialties(seller.id, added, Boolean(seller.cook));
    const cuisineSpecialties = [...seller.cuisineSpecialties, ...added];
    const cook = seller.cook ? { ...seller.cook, cuisines: Array.from(new Set([...seller.cook.cuisines, ...added])) } : seller.cook;
    await patchCurrentSeller({ cuisineSpecialties, cook });
  }

  async function patchCurrentSeller(patch: Partial<SellerProfile>) {
    const sellerId = currentSellerProfile?.id;
    setCurrentSellerProfile((current) => (current ? { ...current, ...patch } : current));
    setSellers((current) => current.map((seller) => (seller.id === sellerId ? { ...seller, ...patch } : seller)));
  }

  async function saveRestaurantProfile(restaurant: RestaurantProfile) {
    if (!currentSellerProfile) {
      return;
    }
    await SellerRepository.updateRestaurant(currentSellerProfile.id, restaurant);
    await patchCurrentSeller({ restaurant });
  }

  async function saveShopProfile(shop: ShopProfile) {
    if (!currentSellerProfile) {
      return;
    }
    await SellerRepository.updateShop(currentSellerProfile.id, shop);
    await patchCurrentSeller({ shop });
  }

  async function saveBusinessInfo(business: BusinessInfo) {
    if (!currentSellerProfile) {
      return;
    }
    await SellerRepository.updateBusiness(currentSellerProfile.id, business);
    await patchCurrentSeller({ business });
  }

  async function submitComplianceDocument(input: ComplianceSubmission) {
    if (!currentSellerProfile || !currentUser) {
      return;
    }
    const current = complianceDocuments.find((document) => document.type === input.type);
    const saved = await ComplianceRepository.submit(currentSellerProfile.id, currentUser.id, input, current);
    setComplianceDocuments((documents) => [...documents.filter((document) => document.type !== saved.type), saved]);
  }

  async function setListingMedia(listing: Listing, media: Listing['media']) {
    const updated = await ListingRepository.updateMedia(listing, media);
    setOwnedListings((current) => mergeById(current, [updated]));
    if (updated.status === 'active') setPublicListings((current) => mergeById(current, [updated]));
    return updated;
  }

  async function saveListing(input: SaveListingInput) {
    if (!currentSellerProfile) {
      return null;
    }

    const { matched, toCreate } = resolveCondimentEntries(input.condimentInputs, condiments);
    const createdCondiments = toCreate.length
      ? await CondimentRepository.createMany(currentSellerProfile, toCreate)
      : [];
    if (createdCondiments.length) {
      setCondiments((current) => mergeById(current, createdCondiments));
    }
    const resolvedCondiments: ListingCondimentEntry[] = [...matched, ...createdCondiments].map(
      (condiment) => ({ condimentId: condiment.id, nameSnapshot: condiment.name })
    );

    let dishId: string | undefined;
    if (input.dishSelection.kind === 'existing') {
      dishId = input.dishSelection.dishId;
    } else if (input.dishSelection.kind === 'new') {
      const newDish = await DishRepository.create(currentSellerProfile, {
        cuisine: input.dishSelection.cuisine,
        name: input.dishSelection.name,
        description: input.dishSelection.description,
        imageUrl: input.dishSelection.imageUrl,
        defaultCondimentIds: resolvedCondiments.map((entry) => entry.condimentId),
      });
      setDishes((current) => mergeById(current, [newDish]));
      dishId = newDish.id;
    }

    const existing = input.id ? getListingById(input.id) : undefined;
    const listing = await ListingRepository.save(
      currentSellerProfile,
      { ...input, dishId, condiments: resolvedCondiments },
      existing
    );

    setOwnedListings((current) => mergeById(current, [listing]));
    if (listing.status === 'active') {
      setPublicListings((current) => mergeById(current, [listing]));
    } else {
      setPublicListings((current) => current.filter((item) => item.id !== listing.id));
    }

    return listing;
  }

  function getListingById(id: string) {
    return listings.find((listing) => listing.id === id);
  }

  function getSellerById(id: string) {
    return sellers.find((seller) => seller.id === id);
  }

  function getDishById(id: string) {
    return dishes.find((dish) => dish.id === id);
  }

  function searchListings(filters: ListingSearchFilters) {
    return filterListings(listings, sellers, filters);
  }

  function getPostById(id: string) {
    return visibleFeedPosts.find((post) => post.id === id);
  }

  function generatePostId() {
    return PostRepository.generateId();
  }

  async function createPost(
    sellerProfile: SellerProfile,
    input: {
      postId?: string;
      mediaType: PostMediaType;
      mediaUrl?: string;
      mediaWidth?: number;
      mediaHeight?: number;
      mediaDurationSeconds?: number;
      caption: string;
      linkTarget?: PostLinkTarget;
      mediaProcessingStatus?: Post['mediaProcessingStatus'];
    }
  ) {
    const post = await PostRepository.create(sellerProfile, input);
    setFeedPosts((current) => mergeById(current, [post]));
    return post;
  }

  async function toggleLike(postId: string, liked: boolean) {
    if (!currentUser) {
      return;
    }

    await PostRepository.setLiked(postId, currentUser.id, liked);
    // Optimistic bump: the Cloud Function's own FieldValue.increment write will
    // land a moment later via the feed's onSnapshot and settle on the same
    // value — this isn't double-counting, just an instant local echo.
    setFeedPosts((current) =>
      current.map((post) =>
        post.id === postId ? { ...post, likeCount: post.likeCount + (liked ? 1 : -1) } : post
      )
    );
  }

  async function addPostComment(postId: string, body: string, reply?: { parentId: string; replyToName?: string }) {
    if (!currentUser || !userProfile) {
      return null;
    }

    const comment = await PostRepository.addComment(
      postId,
      { userId: currentUser.id, displayName: userProfile.displayName },
      body,
      reply
    );
    setFeedPosts((current) =>
      current.map((post) => (post.id === postId ? { ...post, commentCount: post.commentCount + 1 } : post))
    );
    return comment;
  }

  async function editPost(postId: string, input: { caption: string; linkTarget?: PostLinkTarget }) {
    await PostRepository.update(postId, input);
    setFeedPosts((current) =>
      current.map((post) => (post.id === postId ? { ...post, caption: input.caption, linkTarget: input.linkTarget } : post))
    );
  }

  async function deletePost(postId: string) {
    await PostRepository.delete(postId);
    setFeedPosts((current) => current.filter((post) => post.id !== postId));
  }

  async function addToCart(listingId: string, forceReplace = false, selectedOptions: SelectedOption[] = []): Promise<AddToCartResult> {
    if (!currentUser) {
      return { ok: false, requiresReplace: false, requiresAuth: true };
    }

    const listing = getListingById(listingId);
    const decision = resolveAddToCart({ cart, listing, forceReplace, selectedOptions });
    return applyCartDecision(decision, forceReplace);
  }

  async function applyCartDecision(decision: AddToCartDecision, forceReplace: boolean): Promise<AddToCartResult> {
    if (!currentUser || decision.kind === 'not-found') {
      return { ok: false, requiresReplace: false };
    }
    if (decision.kind === 'requires-replace') {
      return { ok: false, requiresReplace: true };
    }
    const nextCart = computeCartTotals(decision.items, decision.sellerId, {
      buyerUserId: currentUser.id,
      createdAt: cart?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      promoCode: forceReplace ? undefined : cart?.promoCode,
    });
    await CartRepository.save(nextCart);
    setCart(nextCart);
    return { ok: true, requiresReplace: false };
  }

  async function addManyToCart(entries: { listingId: string; selectedOptions?: SelectedOption[] }[], forceReplace = false): Promise<AddToCartResult> {
    if (!currentUser) {
      return { ok: false, requiresReplace: false, requiresAuth: true };
    }
    const resolved = entries.map((entry) => ({ listing: getListingById(entry.listingId), selectedOptions: entry.selectedOptions }));
    if (!resolved.length || resolved.some((entry) => !entry.listing)) {
      return { ok: false, requiresReplace: false };
    }
    const decision = resolveAddManyToCart({
      cart,
      entries: resolved.map((entry) => ({ listing: entry.listing!, selectedOptions: entry.selectedOptions })),
      forceReplace,
    });
    return applyCartDecision(decision, forceReplace);
  }

  async function updateCartQuantity(lineKey: string, quantity: number) {
    if (!currentUser || !cart) {
      return;
    }

    const nextItems = cart.items
      .map((item) => (cartLineKey(item) === lineKey ? { ...item, quantity } : item))
      .filter((item) => item.quantity > 0);

    if (!nextItems.length) {
      await CartRepository.clear(currentUser.id);
      setCart(null);
      return;
    }

    const nextCart = computeCartTotals(nextItems, cart.sellerId, {
      buyerUserId: currentUser.id,
      createdAt: cart.createdAt,
      updatedAt: new Date().toISOString(),
      promoCode: cart.promoCode,
    });
    await CartRepository.save(nextCart);
    setCart(nextCart);
  }

  async function clearCart() {
    if (!currentUser) {
      return;
    }

    await CartRepository.clear(currentUser.id);
    setCart(null);
  }

  async function applyPromoCode(code: string): Promise<{ ok: boolean }> {
    if (!currentUser || !cart) {
      return { ok: false };
    }

    if (!resolvePromoCode(code)) {
      return { ok: false };
    }

    const nextCart = computeCartTotals(cart.items, cart.sellerId, {
      buyerUserId: currentUser.id,
      createdAt: cart.createdAt,
      updatedAt: new Date().toISOString(),
      promoCode: code,
    });
    await CartRepository.save(nextCart);
    setCart(nextCart);
    return { ok: true };
  }

  async function toggleFollow(sellerId: string, following: boolean) {
    if (!currentUser) {
      return;
    }

    await FollowRepository.setFollowing(currentUser.id, sellerId, following);
    setFollowedSellerIds((current) =>
      following ? Array.from(new Set([...current, sellerId])) : current.filter((id) => id !== sellerId)
    );
  }

  async function addAddress(address: Omit<Address, 'id' | 'createdAt' | 'updatedAt'>) {
    if (!currentUser) {
      return null;
    }

    const nextAddress = await UserRepository.addAddress(currentUser.id, address);
    setAddresses((current) => mergeById(current, [nextAddress]));
    setUserProfile((current) =>
      current
        ? {
            ...current,
            addresses: mergeById(current.addresses, [nextAddress]),
            updatedAt: new Date().toISOString(),
          }
        : current
    );
    return nextAddress;
  }

  async function placeOrder(addressId: string, fulfilment: OrderFulfilment = 'delivery', slot?: OrderSlot) {
    if (!cart || !currentUser) {
      return null;
    }
    if (fulfilment === 'pickup' && !sellerOffersPickup(getSellerById(cart.sellerId))) {
      return null;
    }
    const timedItems = cart.items.flatMap((item) => {
      const listing = getListingById(item.listingId);
      return listing ? [{ listing, quantity: item.quantity }] : [];
    });
    if (validateCartSlot(getSellerById(cart.sellerId), timedItems, slot)) {
      return null;
    }

    const address = addresses.find((item) => item.id === addressId);
    if (!address) {
      return null;
    }

    const createdAt = new Date().toISOString();
    const orderSeller = getSellerById(cart.sellerId);
    const order: Order = {
      id: '',
      buyerUserId: currentUser.id,
      sellerId: cart.sellerId,
      status: 'pending_payment',
      items: cart.items.map((item, index) => ({
        id: `${item.listingId}-${index}`,
        listingId: item.listingId,
        titleSnapshot: item.titleSnapshot,
        unitPriceSnapshot: item.unitPriceSnapshot,
        quantity: item.quantity,
        imageUrl: item.imageUrl,
        selectedOptions: item.selectedOptions,
        // What the buyer was shown at purchase time (dish + chosen options),
        // kept even if the listing's declaration changes later.
        allergensSnapshot: orderLineAllergens(getListingById(item.listingId), item.selectedOptions),
        // Shown in the cart when ordering (§ 312g BGB): meals and perishable food have none.
        withdrawalRight: listingHasWithdrawalRight(getListingById(item.listingId)),
        // For the admin: from when the dish can be collected / delivered.
        ...(getListingById(item.listingId)?.availability?.handoverFrom
          ? { handoverFromSnapshot: getListingById(item.listingId)?.availability?.handoverFrom }
          : {}),
      })),
      subtotal: cart.subtotal,
      ...fulfilmentTotals(cart, fulfilment),
      currency: 'EUR',
      deliveryMode: getListingById(cart.items[0]?.listingId ?? '')?.deliveryMode ?? 'aosell',
      deliveryAddress: address,
      timeline: [
        { status: 'created', at: createdAt },
        { status: 'pending_payment', at: createdAt },
      ],
      sellerTraderStatus: orderSeller ? sellerTraderStatus(orderSeller) : 'trader',
      termsVersion: TERMS_LAST_UPDATED,
      fulfilment,
      ...(slot ? { scheduledSlot: slot } : {}),
      createdAt,
      updatedAt: createdAt,
    };

    const createdOrder = await OrderRepository.create(order);
    setBuyerOrders((current) => mergeById(current, [createdOrder]));

    await NotificationRepository.create(currentUser.id, {
      type: 'order_created',
      title: translate('notifications.orderCreatedTitle'),
      body: translate('notifications.orderCreatedBody', { orderId: createdOrder.id }),
      isRead: false,
      data: { orderId: createdOrder.id },
    });

    await clearCart();
    return createdOrder;
  }

  async function advanceOrderStatus(orderId: string, nextStatus: OrderStatus) {
    const existing = orders.find((order) => order.id === orderId);
    if (!existing || !getNextStatuses(existing.status).includes(nextStatus)) {
      return;
    }

    const nextOrder = await OrderRepository.advanceStatus(existing, nextStatus);
    setBuyerOrders((current) => mergeById(current, [nextOrder]));
    setSellerOrders((current) => mergeById(current, [nextOrder]));
  }

  async function withdrawFromOrder(orderId: string, input: { itemIds: string[]; name: string; email: string; message?: string }) {
    const existing = buyerOrders.find((order) => order.id === orderId);
    if (!existing) {
      return null;
    }
    const nextOrder = await OrderRepository.declareWithdrawal(existing, input);
    setBuyerOrders((current) => mergeById(current, [nextOrder]));
    return nextOrder;
  }

  function getOrderById(orderId: string) {
    return orders.find((order) => order.id === orderId);
  }

  async function markNotificationRead(notificationId: string) {
    if (!currentUser) {
      return;
    }

    await NotificationRepository.markRead(currentUser.id, notificationId);
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === notificationId ? { ...notification, isRead: true } : notification
      )
    );
  }

  return (
    <AosellContext.Provider
      value={{
        authReady,
        catalogReady: sellersLoaded && listingsLoaded,
        currentUser,
        userProfile,
        addresses,
        sellers,
        currentSellerProfile,
        listings,
        dishes,
        condiments,
        feedPosts: visibleFeedPosts,
        feedReady,
        cart,
        orders,
        notifications,
        signIn,
        signUp,
        signInWithApple,
        signInWithGoogle,
        logout,
        deleteAccount,
        updateUserProfile,
        dietaryPreferences,
        saveDietaryPreferences,
        createSellerProfile,
        ensureSellerProfile,
        setSellerOpen,
        saveCookProfile,
        addCuisineSpecialties,
        saveRestaurantProfile,
        saveBusinessInfo,
        saveShopProfile,
        complianceDocuments,
        submitComplianceDocument,
        saveListing,
        setListingMedia,
        getListingById,
        getSellerById,
        getDishById,
        getPostById,
        searchListings,
        generatePostId,
        createPost,
        toggleLike,
        addPostComment,
        editPost,
        deletePost,
        addToCart,
        addManyToCart,
        updateCartQuantity,
        clearCart,
        applyPromoCode,
        followedSellerIds,
        toggleFollow,
        addAddress,
        placeOrder,
        advanceOrderStatus,
        withdrawFromOrder,
        getOrderById,
        markNotificationRead,
      }}>
      {children}
    </AosellContext.Provider>
  );
}

export function useAosell() {
  const context = useContext(AosellContext);
  if (!context) {
    throw new Error('useAosell must be used within AosellProvider');
  }
  return context;
}
