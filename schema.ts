import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  real,
} from "drizzle-orm/pg-core";

export type CategoryKey = "washers" | "dryers" | "carpet" | "presses" | "boilers" | "belts";
export type ConditionKey = "new" | "refurbished" | "used" | "ready";
export type SpecField = {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "boolean";
  unit?: string;
  options?: string[];
  required?: boolean;
};

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  brand: text("brand").notNull(),
  // String (not a closed enum): admin-created categories work without code changes.
  category: text("category").notNull(),
  subcategory: text("subcategory").notNull(),
  subcategoryAr: text("subcategory_ar").notNull(),
  secondaryCategory: text("secondary_category").notNull().default(""),
  secondaryCategoryAr: text("secondary_category_ar").notNull().default(""),
  condition: text("condition").$type<ConditionKey>().notNull(),
  origin: text("origin").notNull(),
  originAr: text("origin_ar").notNull(),
  capacityKg: integer("capacity_kg").notNull(),
  guaranteeMonths: integer("guarantee_months").notNull(),
  price: integer("price").notNull(),
  oldPrice: integer("old_price"),
  imageUrl: text("image_url").notNull(),
  videoUrl: text("video_url").notNull(),
  description: text("description").notNull(),
  features: jsonb("features").$type<string[]>().notNull().default([]),
  // Arbitrary technical data defined by the category schema in the admin panel.
  customAttributes: jsonb("custom_attributes").$type<Record<string, string | number | boolean>>().notNull().default({}),
  dimensions: text("dimensions").notNull(),
  weightKg: integer("weight_kg").notNull(),
  power: text("power").notNull(),
  isSpotlight: boolean("is_spotlight").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  isSold: boolean("is_sold").notNull().default(false),
  reservedUntil: timestamp("reserved_until", { withTimezone: true }),
  reservedByPhone: text("reserved_by_phone"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  type: text("type").$type<"temporary" | "confirmed">().notNull(),
  status: text("status")
    .$type<"pending_deposit" | "active" | "expired" | "converted" | "cancelled">()
    .notNull()
    .default("active"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  depositAmount: integer("deposit_amount").notNull().default(0),
  depositPaid: boolean("deposit_paid").notNull().default(false),
  depositRef: text("deposit_ref").notNull().default(""),
  depositPaymentStatus: text("deposit_payment_status")
    .$type<"pending" | "test" | "paid" | "failed" | "refunded">()
    .notNull()
    .default("pending"),
  legalVersion: text("legal_version").notNull().default(""),
  legalAcceptedAt: timestamp("legal_accepted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  distanceKm: real("distance_km").notNull(),
  subtotal: integer("subtotal").notNull(),
  shippingFee: integer("shipping_fee").notNull(),
  installationFee: integer("installation_fee").notNull(),
  vat: integer("vat").notNull(),
  total: integer("total").notNull(),
  paymentMethod: text("payment_method").$type<"mada" | "apple_pay" | "bank_transfer">().notNull(),
  paymentRef: text("payment_ref").notNull(),
  paymentStatus: text("payment_status")
    .$type<"pending" | "test" | "paid" | "failed" | "refunded">()
    .notNull()
    .default("pending"),
  paymentProvider: text("payment_provider").notNull().default(""),
  depositAmount: integer("deposit_amount").notNull().default(0),
  balanceDue: integer("balance_due").notNull().default(0),
  riskScore: integer("risk_score").notNull().default(0),
  legalVersion: text("legal_version").notNull().default(""),
  legalAcceptedAt: timestamp("legal_accepted_at", { withTimezone: true }),
  status: text("status")
    .$type<"pending_payment" | "paid" | "shipping" | "delivered" | "installed" | "cancelled">()
    .notNull()
    .default("pending_payment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
});

/** Append-only payment ledger for reconciliation and audit. */
export const paymentTransactions = pgTable("payment_transactions", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
  bookingId: integer("booking_id").references(() => bookings.id, { onDelete: "set null" }),
  kind: text("kind").$type<"purchase" | "deposit" | "refund">().notNull(),
  method: text("method").$type<"mada" | "apple_pay" | "bank_transfer">().notNull(),
  provider: text("provider").notNull().default(""),
  providerRef: text("provider_ref").notNull().default(""),
  amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("SAR"),
  status: text("status").$type<"pending" | "test" | "paid" | "failed" | "refunded">().notNull().default("pending"),
  meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const technicians = pgTable("technicians", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  specialty: text("specialty").notNull(),
  status: text("status").$type<"available" | "busy">().notNull().default("available"),
  completedJobs: integer("completed_jobs").notNull().default(0),
  rating: real("rating").notNull().default(4.8),
});

export const maintenanceRequests = pgTable("maintenance_requests", {
  id: serial("id").primaryKey(),
  facilityName: text("facility_name").notNull(),
  phone: text("phone").notNull(),
  machineBrand: text("machine_brand").notNull(),
  errorDescription: text("error_description").notNull(),
  serviceType: text("service_type").$type<"field" | "workshop">().notNull(),
  city: text("city").notNull().default("جدة"),
  status: text("status")
    .$type<"new" | "accepted" | "assigned" | "en_route" | "in_progress" | "done">()
    .notNull()
    .default("new"),
  technicianId: integer("technician_id").references(() => technicians.id, {
    onDelete: "set null",
  }),
  etaMinutes: integer("eta_minutes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Dynamic taxonomy: admin can add main/sub/secondary sections at runtime. */
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull().default(""),
  icon: text("icon").notNull().default("📦"),
  level: integer("level").notNull().default(1), // 1=main 2=sub 3=secondary
  parentKey: text("parent_key"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  capacityUnit: text("capacity_unit").notNull().default("كجم"),
  // No-code product fields for this category (pressure, fuel, speed, etc.).
  specSchema: jsonb("spec_schema").$type<SpecField[]>().notNull().default([]),
  // Guidance used by the central AI for admin-created equipment categories.
  aiInstructions: text("ai_instructions").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Immutable audit trail for every sensitive action. */
/** Owner credential and session revocation state (single-owner installation). */
export const adminCredentials = pgTable("admin_credentials", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().default("owner").unique(),
  passwordHash: text("password_hash").notNull(),
  sessionVersion: integer("session_version").notNull().default(1),
  passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AdminCredential = typeof adminCredentials.$inferSelect;

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  actorType: text("actor_type").$type<"admin" | "customer" | "guest" | "system">().notNull(),
  actorId: text("actor_id").notNull().default(""),
  action: text("action").notNull(),
  entity: text("entity").notNull().default(""),
  entityId: text("entity_id").notNull().default(""),
  ip: text("ip").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** AI security engine events: fraud, intrusion, abuse, phishing. */
export const securityEvents = pgTable("security_events", {
  id: serial("id").primaryKey(),
  kind: text("kind")
    .$type<"login_fail" | "rate_limit" | "fraud" | "injection" | "phishing" | "bot" | "anomaly">()
    .notNull(),
  severity: text("severity").$type<"low" | "medium" | "high" | "critical">().notNull().default("low"),
  score: integer("score").notNull().default(0),
  ip: text("ip").notNull().default(""),
  path: text("path").notNull().default(""),
  detail: text("detail").notNull().default(""),
  blocked: boolean("blocked").notNull().default(false),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** IP / phone blocklist maintained by the AI engine + admin. */
export const blocklist = pgTable("blocklist", {
  id: serial("id").primaryKey(),
  value: text("value").notNull().unique(),
  type: text("type").$type<"ip" | "phone">().notNull().default("ip"),
  reason: text("reason").notNull().default(""),
  until: timestamp("until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Services shown in the animated icon bar — fully admin-managed. */
export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  icon: text("icon").notNull().default("⚙️"),
  href: text("href").notNull().default("/"),
  color: text("color").notNull().default("#c5a059"),
  kind: text("kind").$type<"section" | "service">().notNull().default("service"),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Global site settings editable by the system administrator. */
export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull().default("شركة النجيب المتطورة لمعدات المغاسل والفنادق"),
  tagline: text("tagline").notNull().default("جديد · مستخدم"),
  phone: text("phone").notNull().default("0126000000"),
  whatsapp: text("whatsapp").notNull().default("966555000000"),
  city: text("city").notNull().default("جدة، المملكة العربية السعودية"),
  warehouseAddress: text("warehouse_address").notNull().default("المنطقة الصناعية الثالثة، جدة"),
  marqueeText: text("marquee_text").notNull().default(""),
  heroNote: text("hero_note").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Service = typeof services.$inferSelect;
export type SiteSettings = typeof siteSettings.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type SecurityEvent = typeof securityEvents.$inferSelect;

/** Registered customers (account required only to reserve / buy). */
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  facilityName: text("facility_name").notNull().default(""),
  email: text("email").notNull().default(""),
  city: text("city").notNull().default("جدة"),
  district: text("district").notNull().default(""),
  address: text("address").notNull().default(""),
  lat: real("lat"),
  lng: real("lng"),
  distanceKm: real("distance_km"),
  notes: text("notes").notNull().default(""),
  legalVersion: text("legal_version").notNull().default(""),
  legalAcceptedAt: timestamp("legal_accepted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Shopping cart lines belonging to a customer. */
export const cartItems = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  mode: text("mode").$type<"buy" | "reserve">().notNull().default("buy"),
  qty: integer("qty").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Company bank / payment destination — editable by the system admin only. */
export const paymentSettings = pgTable("payment_settings", {
  id: serial("id").primaryKey(),
  beneficiaryName: text("beneficiary_name").notNull().default(""),
  bankName: text("bank_name").notNull().default(""),
  iban: text("iban").notNull().default(""),
  accountNumber: text("account_number").notNull().default(""),
  vatNumber: text("vat_number").notNull().default(""),
  enableMada: boolean("enable_mada").notNull().default(true),
  enableApplePay: boolean("enable_apple_pay").notNull().default(true),
  enableTransfer: boolean("enable_transfer").notNull().default(true),
  depositPercent: integer("deposit_percent").notNull().default(100),
  isApproved: boolean("is_approved").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Media uploaded by the admin from phone or desktop. */
export const mediaAssets = pgTable("media_assets", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  kind: text("kind").$type<"image" | "video">().notNull(),
  title: text("title").notNull().default(""),
  sizeKb: integer("size_kb").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Digital Equipment Passport — an immutable, verifiable service history
 * for every single machine (especially used/refurbished units).
 * This is what buyers of second-hand industrial equipment actually fear:
 * "what is the real history of this machine?"
 */
export const equipmentPassport = pgTable("equipment_passport", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  serialNo: text("serial_no").notNull().unique(),
  verifyCode: text("verify_code").notNull().unique(),
  manufactureYear: integer("manufacture_year"),
  operatingHours: integer("operating_hours").notNull().default(0),
  inspectionScore: integer("inspection_score").notNull().default(0),
  inspectedBy: text("inspected_by").notNull().default(""),
  inspectedAt: timestamp("inspected_at", { withTimezone: true }),
  partsReplaced: jsonb("parts_replaced").$type<string[]>().notNull().default([]),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Append-only lifecycle events for a machine (audit-grade provenance). */
export const passportEvents = pgTable("passport_events", {
  id: serial("id").primaryKey(),
  passportId: integer("passport_id").notNull().references(() => equipmentPassport.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"inspection" | "repair" | "sale" | "install" | "service">().notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull().default(""),
  byName: text("by_name").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EquipmentPassport = typeof equipmentPassport.$inferSelect;
export type PassportEvent = typeof passportEvents.$inferSelect;

/** Ready-made turnkey packages: a full laundry sold as one deal. */
export const bundles = pgTable("bundles", {
  id: serial("id").primaryKey(),
  nameAr: text("name_ar").notNull(),
  shopType: text("shop_type").$type<"small" | "medium" | "central" | "hotel" | "hospital" | "carpet">().notNull(),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  videoUrl: text("video_url").notNull().default(""),
  itemsJson: jsonb("items_json").$type<{ productId: number; qty: number; role: string }[]>().notNull().default([]),
  listPrice: integer("list_price").notNull().default(0),
  bundlePrice: integer("bundle_price").notNull().default(0),
  capacityNote: text("capacity_note").notNull().default(""),
  includesInstall: boolean("includes_install").notNull().default(true),
  includesTraining: boolean("includes_training").notNull().default(true),
  warrantyMonths: integer("warranty_months").notNull().default(12),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Bundle = typeof bundles.$inferSelect;

/**
 * Special / import requests: any machine the customer needs that is not in
 * the catalogue — sourced locally, from the Gulf, or imported worldwide.
 */
export const specialRequests = pgTable("special_requests", {
  id: serial("id").primaryKey(),
  refNo: text("ref_no").notNull().unique(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull().default("جدة"),
  sector: text("sector")
    .$type<"home" | "workshop" | "factory" | "company" | "government" | "hotel" | "hospital" | "other">()
    .notNull()
    .default("other"),
  itemName: text("item_name").notNull(),
  brand: text("brand").notNull().default(""),
  model: text("model").notNull().default(""),
  quantity: integer("quantity").notNull().default(1),
  specs: text("specs").notNull().default(""),
  sourceCountry: text("source_country").notNull().default("any"),
  budget: integer("budget"),
  urgency: text("urgency").$type<"normal" | "urgent">().notNull().default("normal"),
  attachmentUrl: text("attachment_url").notNull().default(""),
  status: text("status")
    .$type<"new" | "sourcing" | "quoted" | "approved" | "ordered" | "shipping" | "delivered" | "closed">()
    .notNull()
    .default("new"),
  quotedPrice: integer("quoted_price"),
  etaDays: integer("eta_days"),
  adminNote: text("admin_note").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SpecialRequest = typeof specialRequests.$inferSelect;

/**
 * Sealed-bid auctions. Bids are PRIVATE: only the system administrator can
 * see amounts and bidders while the auction runs. When it closes, only the
 * winner's name is published on the storefront.
 */
export const auctions = pgTable("auctions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  videoUrl: text("video_url").notNull().default(""),
  kind: text("kind").$type<"single" | "bundle">().notNull().default("single"),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  bundleId: integer("bundle_id").references(() => bundles.id, { onDelete: "set null" }),
  itemsNote: text("items_note").notNull().default(""),
  marketValue: integer("market_value").notNull().default(0),
  startPrice: integer("start_price").notNull().default(0),
  reservePrice: integer("reserve_price").notNull().default(0),
  bidStep: integer("bid_step").notNull().default(500),
  entryFee: integer("entry_fee").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  extendedTimes: integer("extended_times").notNull().default(0),
  status: text("status").$type<"draft" | "live" | "closed" | "awarded" | "cancelled">().notNull().default("draft"),
  showBidCount: boolean("show_bid_count").notNull().default(true),
  // ---- project-enablement model (cost price, zero interest, free perks) ----
  costPrice: integer("cost_price").notNull().default(0),
  zeroInterest: boolean("zero_interest").notNull().default(true),
  free�nsdaln�2bool%an8"fre�}insP�ll").njtNud,(	>lgfaUlt*Tru%	, "fveaAoml�q�ionYng; bmk,aa~8rfr�e[c/=ii{kIofi�c").ltOull(-.fefa5|t(�v1e).  frteCo&su,|)ng: fm/Leanfree_�/N{U,tyvf")*npnelm().de�a�lt(Truu),
  lai*4efanceNo�e; Eexp�"}iiNteNqnke_~ode ).[n�NUlL(	.le&�ult("��يانة!��X���٣Ȩ��ة ب��X�ۘȱ(رمزية ؊��ܷъ!й؅ل ��хيد ��الت݆ق�� ������b))
(`RgjgctNO4m: texth"prjectno`e#!.ootF7ll().D�f�5�t('")(
 "%x`eaue$Monthn1ocoma:"i.tec�r("epPectep_iOjth,y_i.bnme"I.nkt
tnl().de�!ult)0(J` wI�ferN�me2 �lxt)"g}oneroame").no0Nqll().cofaudth"i(
  w)n\epBifEd:�indgger(�7k.NerWBid_�d"!4
  wifneroount: i.ueger("uineb_amouft2-,2 ejnktgCElAtx vemestaMp("�nnounced_Au" { withTim�z�nu: tzue m),
  #reauedCt:!ti-lcvamp zcreq�ed]at&, z(�ivhmmeZOne: ��wdh}).notGu\j().DefauhtN+w(),}(;

n8* I,divkdua� �E!�ed byl ₔ {ever dx�os�d qubl�sdy/ "/*e|porp c/nwt a5ctig~Bifs =�pgTqble( aukTion_bi�s", {
� id: se�Ial(")d"-.xrmMa2xKe9 +,t q�stao~id� iftuge�("`uctmon_kd").No4Nu�l()&re�erd�cas)))0?> auctions,�d, { onDelete: "cascade" }),
  bidderName: text("bidder_name").notNull(),
  entityName: text("entity_name").notNull().default(""),
  phone: text("phone").notNull(),
  city: text("city").notNull().default("جدة"),
  amount: integer("amount").notNull(),
  note: text("note").notNull().default(""),
  ip: text("ip").notNull().default(""),
  riskScore: integer("risk_score").notNull().default(0),
  flagged: boolean("flagged").notNull().default(false),
  isWinner: boolean("is_winner").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Auction = typeof auctions.$inferSelect;
export type AuctionBid = typeof auctionBids.$inferSelect;

/**
 * Dutch-style clearance: the price drops automatically each day until the
 * machine sells or hits its floor price. Best tool for moving aged stock.
 */
export const clearanceDeals = pgTable("clearance_deals", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  startPrice: integer("start_price").notNull(),
  floorPrice: integer("floor_price").notNull(),
  dropPerDay: integer("drop_per_day").notNull().default(100),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  reason: text("reason").notNull().default("تصفية مخزون"),
  status: text("status").$type<"live" | "sold" | "ended">().notNull().default("live"),
  soldPrice: integer("sold_price"),
  soldTo: text("sold_to").notNull().default(""),
  soldAt: timestamp("sold_at", { withTimezone: true }),
  watchers: integer("watchers").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ClearanceDeal = typeof clearanceDeals.$inferSelect;

export type PaymentTransaction = typeof paymentTransactions.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type PaymentSettings = typeof paymentSettings.$inferSelect;
export type MediaAsset = typeof mediaAssets.$inferSelect;

/** Commercial advertising slots sold to third parties. */
export const ads = pgTable("ads", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  advertiser: text("advertiser").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  linkUrl: text("link_url").notNull().default(""),
  ctaLabel: text("cta_label").notNull().default("اعرف المزيد"),
  bgFrom: text("bg_from").notNull().default("#1a1408"),
  bgTo: text("bg_to").notNull().default("#0f1115"),
  accent: text("accent").notNull().default("#c5a059"),
  badge: text("badge").notNull().default("إعلان"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  clicks: integer("clicks").notNull().default(0),
  impressions: integer("impressions").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Company news / alerts ticker managed by the system administrator. */
export const newsItems = pgTable("news_items", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  kind: text("kind").$type<"news" | "alert" | "offer" | "info">().notNull().default("news"),
  linkUrl: text("link_url").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  pinned: boolean("pinned").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Ad = typeof ads.$inferSelect;
export type NewsItem = typeof newsItems.$inferSelect;

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Booking = typeof bookings.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Technician = typeof technicians.$inferSelect;
export type MaintenanceRequest = typeof maintenanceRequests.$inferSelect;
