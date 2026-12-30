import type { BusinessInfo } from "./business";
import type { ProductDetails } from "./product";
import type { ShopProfile } from "./shop";
import type { Allergen, CookProfile, Cuisine, FoodDetails, ListingAvailability, OptionGroup, RestaurantProfile, SelectedOption } from "./culinary";

export type { Cuisine } from "./culinary";

export type UUID = string;
export type ISODateString = string;
export type CurrencyCode = "EUR";
export type CountryCode = string;
export type LanguageCode = string;

export type UserRole = "buyer" | "seller" | "admin" | "courier";
export type SellerType = "shop" | "restaurant" | "individual";
export type ListingType = "product" | "meal";
export type DeliveryMode = "aosell" | "seller";
export type CondimentCategory =
  | "spice"
  | "protein"
  | "vegetable"
  | "starch"
  | "seasoning"
  | "other";
export type ListingStatus =
  | "draft"
  | "active"
  | "paused"
  | "hidden"
  | "archived";
export type OrderStatus =
  | "created"
  | "pending_payment"
  | "paid"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "canceled"
  | "refunded";
export type PaymentStatus =
  | "requires_payment"
  | "processing"
  | "succeeded"
  | "failed"
  | "canceled"
  | "refunded";
export type NotificationType =
  | "order_created"
  | "order_paid"
  | "order_confirmed"
  | "order_status_changed"
  | "listing_published"
  | "listing_rejected"
  | "payout_sent"
  | "delivery_offered"
  | "order_withdrawn"
  | "moderation_decision"
  | "system_message";
export type CourierAvailability = "available" | "offline" | "on_delivery";
export type CourierAssignmentStatus = "offered" | "accepted" | "declined";
export type VerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected";
export type MediaType = "image" | "video";
export type PostMediaType = "image" | "video" | "text";
export type PostLinkTargetType = "listing" | "seller";

export interface Money {
  amountCents: number;
  currency: CurrencyCode;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Address {
  id: UUID;
  fullName: string;
  phoneNumber: string;
  line1: string;
  line2?: string;
  postalCode: string;
  city: string;
  state?: string;
  countryCode: CountryCode;
  location?: GeoPoint;
  instructions?: string;
  isDefault?: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface AppUser {
  id: UUID;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface UserProfile {
  userId: UUID;
  firstName: string;
  lastName: string;
  displayName: string;
  avatarUrl?: string;
  phoneNumber?: string;
  bio?: string;
  countryCode?: CountryCode;
  city?: string;
  preferredLanguage?: LanguageCode;
  addresses: Address[];
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface SellerProfile {
  id: UUID;
  ownerUserId: UUID;
  type: SellerType;
  brandName: string;
  legalName?: string;
  description?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  email?: string;
  phoneNumber?: string;
  countryCode: CountryCode;
  city: string;
  address?: Address;
  location?: GeoPoint;
  deliveryModes: DeliveryMode[];
  verificationStatus: VerificationStatus;
  ratingAverage?: number;
  ratingCount?: number;
  followerCount?: number;
  isOpen?: boolean;
  tags: string[];
  cuisineSpecialties: Cuisine[];
  /** Cooking side of the profile (home cooks and restaurants). */
  cook?: CookProfile;
  /** Service modes, features and menu order — restaurants only. */
  restaurant?: RestaurantProfile;
  /** Shops only: click & collect, delivery, hours, specialties, aisle order. */
  shop?: ShopProfile;
  /** Public legal identity (Impressum) — required for restaurants and shops. */
  business?: BusinessInfo;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type CourierVehicleType = 'bike' | 'scooter' | 'car';

export interface CourierProfile {
  id: UUID;
  ownerUserId: UUID;
  displayName: string;
  phoneNumber: string;
  countryCode: CountryCode;
  city: string;
  vehicleType?: CourierVehicleType;
  location?: GeoPoint;
  availability: CourierAvailability;
  verificationStatus: VerificationStatus;
  totalEarnedCents?: number;
  // Day-level intent only ("I plan to be available"), not a hard booking —
  // no time windows, no enforcement. ISO date strings (YYYY-MM-DD).
  plannedAvailabilityDates?: string[];
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Dish {
  id: UUID;
  cuisine: Cuisine;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  defaultCondimentIds: UUID[];
  /** Matching entry of the shared AFRICAN_DISHES catalog. */
  referenceDishKey?: string;
  createdBySellerId?: UUID;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Condiment {
  id: UUID;
  name: string;
  normalizedName: string;
  aliases: string[];
  category?: CondimentCategory;
  createdBySellerId?: UUID;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface ListingCondimentEntry {
  condimentId: UUID;
  nameSnapshot: string;
}

export interface PostLinkTarget {
  type: PostLinkTargetType;
  listingId?: UUID;
  sellerId?: UUID;
}

export interface Post {
  id: UUID;
  sellerId: UUID;
  mediaType: PostMediaType;
  mediaUrl?: string;
  mediaWidth?: number;
  mediaHeight?: number;
  mediaDurationSeconds?: number;
  caption: string;
  linkTarget?: PostLinkTarget;
  mediaProcessingStatus?: 'pending' | 'ready' | 'failed';
  /** Cover image of a video, written by the server once it is converted. */
  posterUrl?: string;
  likeCount: number;
  commentCount: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface PostComment {
  id: UUID;
  postId: UUID;
  authorUserId: UUID;
  authorDisplayNameSnapshot: string;
  body: string;
  createdAt: ISODateString;
  /** A reply: the top-level comment of its thread (one level, as on Instagram / TikTok). */
  parentId?: UUID;
  /** A reply to a reply shows "@name" first. */
  replyToName?: string;
  /** Counted by the server (functions/src/index.ts). */
  likeCount?: number;
  replyCount?: number;
  /** Hidden by the post's creator: only its author still sees it. */
  hidden?: boolean;
}

export interface ListingMedia {
  id: UUID;
  type: MediaType;
  url: string;
  thumbnailUrl?: string;
  altText?: string;
  width?: number;
  height?: number;
  durationSeconds?: number;
  sortOrder: number;
}

export interface ListingAttribute {
  key: string;
  label: string;
  value: string | number | boolean;
}

export interface Inventory {
  quantity?: number;
  isUnlimited: boolean;
  sku?: string;
  /** Dishes: portions the cook can make per week (Monday–Sunday). Absent = no limit. See weekly-portions.ts. */
  weeklyPortions?: number;
}

export interface Listing {
  id: UUID;
  sellerId: UUID;
  type: ListingType;
  title: string;
  slug: string;
  /** Public code like "DGT8MH", assigned by the server shortly after creation (see listing-codes.ts). */
  shortCode?: string;
  shortDescription?: string;
  description: string;
  price: Money;
  compareAtPrice?: Money;
  status: ListingStatus;
  deliveryMode: DeliveryMode;
  countryCode: CountryCode;
  city: string;
  tags: string[];
  categories: string[];
  media: ListingMedia[];
  attributes: ListingAttribute[];
  inventory: Inventory;
  /** Portions sold per week ("2026-W51" → 12), counted by the server only. */
  weekSales?: Record<string, number>;
  dishId?: UUID;
  condiments: ListingCondimentEntry[];
  /** Ingredients, allergens, diets, portion… for meals and food products. */
  food?: FoodDetails;
  /** Sides, sizes, extras… the buyer picks before adding to cart. */
  options?: OptionGroup[];
  /** Shop products: variants, unit price data and the labelling the law requires by kind. */
  product?: ProductDetails;
  /** Days/hours the item is served (plat du jour, lunch only…). */
  availability?: ListingAvailability;
  averageRating?: number;
  reviewCount?: number;
  linkedVideoUrl?: string;
  isFeatured: boolean;
  publishedAt?: ISODateString;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CartItem {
  listingId: UUID;
  titleSnapshot: string;
  unitPriceSnapshot: Money;
  quantity: number;
  imageUrl?: string;
  /** Options chosen by the buyer; their price is included in unitPriceSnapshot. */
  selectedOptions?: SelectedOption[];
}

export interface Cart {
  id: UUID;
  buyerUserId: UUID;
  sellerId: UUID;
  items: CartItem[];
  subtotal: Money;
  deliveryFee: Money;
  discount: Money;
  promoCode?: string;
  total: Money;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface OrderItem {
  id: UUID;
  listingId: UUID;
  titleSnapshot: string;
  unitPriceSnapshot: Money;
  quantity: number;
  imageUrl?: string;
  /** Options chosen by the buyer; their price is included in unitPriceSnapshot. */
  selectedOptions?: SelectedOption[];
  /** Allergens declared when the order was placed (proof for both sides). */
  allergensSnapshot?: Allergen[];
  /** The 14-day right of withdrawal applied to this line when ordered (see legal.ts). */
  withdrawalRight?: boolean;
  /** When the dish could leave the kitchen, as set on the listing (for the admin, see ListingAvailability.handoverFrom). */
  handoverFromSnapshot?: string;
}

/** A withdrawal declared through the withdrawal button (§ 356a BGB). */
export interface OrderWithdrawal {
  declaredAt: ISODateString;
  /** Order lines withdrawn from. */
  itemIds: string[];
  /** Name and e-mail the buyer gave; the receipt is sent to this address. */
  name: string;
  email: string;
  message?: string;
}

export interface OrderTimelineEntry {
  status: OrderStatus;
  at: ISODateString;
  note?: string;
  actorUserId?: UUID;
}

export interface Order {
  id: UUID;
  buyerUserId: UUID;
  sellerId: UUID;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: Money;
  deliveryFee: Money;
  total: Money;
  currency: CurrencyCode;
  deliveryMode: DeliveryMode;
  deliveryAddress: Address;
  timeline: OrderTimelineEntry[];
  notes?: string;
  courierId?: UUID;
  courierAssignmentStatus?: CourierAssignmentStatus;
  declinedCourierIds?: UUID[];
  courierCommission?: Money;
  /** Preparation time the seller promised when accepting. */
  prepMinutes?: number;
  /** When the seller expects the order to be ready (accept time + prepMinutes). */
  estimatedReadyAt?: ISODateString;
  /** Set when the seller marks the order ready; the status stays 'preparing'. */
  readyAt?: ISODateString;
  /** Set by the server once a refused/cancelled paid order is refunded. */
  refundedAt?: ISODateString;
  /** Trader or private seller, as shown to the buyer when ordering (§ 312l BGB). */
  sellerTraderStatus?: "trader" | "private";
  /** Version (date) of the terms the buyer accepted with the order. */
  termsVersion?: string;
  withdrawal?: OrderWithdrawal;
  /** Delivery (default, also for older orders) or pickup at the seller (see fulfilment.ts). */
  fulfilment?: OrderFulfilment;
  /** Where to collect a pickup order; written by the server once the order is paid. */
  pickupAddress?: PickupAddress;
  /** Pre-order: the slot the buyer chose (see preorder.ts). Absent = as soon as possible. */
  scheduledSlot?: OrderSlot;
  /** Live courier position while on the way (see tracking.ts). */
  courierPosition?: CourierPosition;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type OrderFulfilment = "delivery" | "pickup";

export interface CourierPosition {
  lat: number;
  lng: number;
  at: ISODateString;
}

/** A 30-minute window for delivery or pickup. */
export interface OrderSlot {
  startsAt: ISODateString;
  endsAt: ISODateString;
}

/** Pickup address, kept private at seller_profiles/{id}/private/pickup. */
export interface PickupAddress {
  street: string;
  postalCode: string;
  city: string;
  /** Floor, doorbell name, entrance… */
  instructions?: string;
}

export interface Payment {
  id: UUID;
  orderId: UUID;
  provider: "stripe";
  providerPaymentIntentId?: string;
  status: PaymentStatus;
  amount: Money;
  paidAt?: ISODateString;
  refundedAt?: ISODateString;
  failureReason?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Review {
  id: UUID;
  orderId: UUID;
  listingId?: UUID;
  sellerId: UUID;
  buyerUserId: UUID;
  rating: 1 | 2 | 3 | 4 | 5;
  comment?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Notification {
  id: UUID;
  userId: UUID;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, string>;
  isRead: boolean;
  createdAt: ISODateString;
}

export type PartnerLeadBusinessType = "restaurant" | "grocery" | "caterer";

export interface PartnerLead {
  id: UUID;
  businessName: string;
  businessType: PartnerLeadBusinessType;
  neighborhood: string;
  phoneNumber: string;
  email: string;
  city: string;
  status: "new";
  createdAt: ISODateString;
}

export interface SellerProductImportRow {
  externalId?: string;
  title: string;
  description?: string;
  type: ListingType;
  priceAmount: number;
  currency: CurrencyCode;
  quantity?: number;
  sku?: string;
  city?: string;
  countryCode?: CountryCode;
  deliveryMode?: DeliveryMode;
  imageUrls?: string[];
  videoUrl?: string;
  tags?: string[];
  categories?: string[];
}

export interface AuditFields {
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface BaseEntity extends AuditFields {
  id: UUID;
}

export interface DatabaseSchema {
  users: AppUser;
  user_profiles: UserProfile;
  seller_profiles: SellerProfile;
  courier_profiles: CourierProfile;
  listings: Listing;
  carts: Cart;
  orders: Order;
  payments: Payment;
  reviews: Review;
  notifications: Notification;
  dishes: Dish;
  condiments: Condiment;
  posts: Post;
  partner_leads: PartnerLead;
}
