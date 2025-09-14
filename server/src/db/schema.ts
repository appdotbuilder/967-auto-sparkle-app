import { 
  serial, 
  text, 
  pgTable, 
  timestamp, 
  numeric, 
  integer, 
  boolean, 
  pgEnum,
  doublePrecision
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const languageEnum = pgEnum('language', ['ar', 'en']);
export const vehicleTypeEnum = pgEnum('vehicle_type', ['sedan', 'suv', 'pickup']);
export const bookingStatusEnum = pgEnum('booking_status', ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled']);
export const paymentMethodEnum = pgEnum('payment_method', ['cash', 'transfer']);
export const contentStatusEnum = pgEnum('content_status', ['draft', 'published']);
export const serviceExecutionEnum = pgEnum('service_execution', ['solo', 'team']);

// Services table
export const servicesTable = pgTable('services', {
  id: serial('id').primaryKey(),
  name_ar: text('name_ar').notNull(),
  name_en: text('name_en').notNull(),
  description_ar: text('description_ar').notNull(),
  description_en: text('description_en').notNull(),
  base_price: numeric('base_price', { precision: 10, scale: 2 }).notNull(),
  solo_price: numeric('solo_price', { precision: 10, scale: 2 }).notNull(),
  team_price: numeric('team_price', { precision: 10, scale: 2 }).notNull(),
  estimated_duration: integer('estimated_duration').notNull(), // in minutes
  is_active: boolean('is_active').default(true).notNull(),
  display_order: integer('display_order').default(0).notNull(),
  image_url: text('image_url'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Add-ons table
export const addOnsTable = pgTable('add_ons', {
  id: serial('id').primaryKey(),
  name_ar: text('name_ar').notNull(),
  name_en: text('name_en').notNull(),
  description_ar: text('description_ar').notNull(),
  description_en: text('description_en').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  estimated_duration: integer('estimated_duration').notNull(), // in minutes
  is_active: boolean('is_active').default(true).notNull(),
  display_order: integer('display_order').default(0).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Customers table
export const customersTable = pgTable('customers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  whatsapp_verified: boolean('whatsapp_verified').default(false).notNull(),
  preferred_language: languageEnum('preferred_language').default('ar').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Bookings table
export const bookingsTable = pgTable('bookings', {
  id: serial('id').primaryKey(),
  order_number: text('order_number').notNull(),
  customer_id: integer('customer_id').references(() => customersTable.id).notNull(),
  service_id: integer('service_id').references(() => servicesTable.id).notNull(),
  vehicle_type: vehicleTypeEnum('vehicle_type').notNull(),
  execution_type: serviceExecutionEnum('execution_type').notNull(),
  scheduled_date: timestamp('scheduled_date').notNull(),
  scheduled_time: text('scheduled_time').notNull(),
  location_address: text('location_address').notNull(),
  location_lat: doublePrecision('location_lat').notNull(),
  location_lng: doublePrecision('location_lng').notNull(),
  location_notes: text('location_notes'),
  distance_km: doublePrecision('distance_km'),
  base_price: numeric('base_price', { precision: 10, scale: 2 }).notNull(),
  distance_fee: numeric('distance_fee', { precision: 10, scale: 2 }).default('0').notNull(),
  total_price: numeric('total_price', { precision: 10, scale: 2 }).notNull(),
  payment_method: paymentMethodEnum('payment_method').notNull(),
  status: bookingStatusEnum('status').default('pending').notNull(),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Booking add-ons junction table
export const bookingAddOnsTable = pgTable('booking_add_ons', {
  id: serial('id').primaryKey(),
  booking_id: integer('booking_id').references(() => bookingsTable.id).notNull(),
  add_on_id: integer('add_on_id').references(() => addOnsTable.id).notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Content management table
export const contentPagesTable = pgTable('content_pages', {
  id: serial('id').primaryKey(),
  page_key: text('page_key').notNull(),
  section_key: text('section_key').notNull(),
  field_key: text('field_key').notNull(),
  content_ar: text('content_ar'),
  content_en: text('content_en'),
  content_type: text('content_type').notNull(), // 'text', 'html', 'image_url', 'json'
  status: contentStatusEnum('status').default('draft').notNull(),
  version: integer('version').default(1).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Gallery images table
export const galleryImagesTable = pgTable('gallery_images', {
  id: serial('id').primaryKey(),
  title_ar: text('title_ar'),
  title_en: text('title_en'),
  image_url: text('image_url').notNull(),
  before_image_url: text('before_image_url'),
  after_image_url: text('after_image_url'),
  category: text('category'),
  is_featured: boolean('is_featured').default(false).notNull(),
  display_order: integer('display_order').default(0).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Testimonials table
export const testimonialsTable = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  customer_name: text('customer_name').notNull(),
  rating: integer('rating').notNull(),
  comment_ar: text('comment_ar'),
  comment_en: text('comment_en'),
  is_featured: boolean('is_featured').default(false).notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// FAQ table
export const faqTable = pgTable('faqs', {
  id: serial('id').primaryKey(),
  question_ar: text('question_ar').notNull(),
  question_en: text('question_en').notNull(),
  answer_ar: text('answer_ar').notNull(),
  answer_en: text('answer_en').notNull(),
  category: text('category'),
  display_order: integer('display_order').default(0).notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Subscription plans table
export const subscriptionPlansTable = pgTable('subscription_plans', {
  id: serial('id').primaryKey(),
  name_ar: text('name_ar').notNull(),
  name_en: text('name_en').notNull(),
  description_ar: text('description_ar').notNull(),
  description_en: text('description_en').notNull(),
  price_monthly: numeric('price_monthly', { precision: 10, scale: 2 }).notNull(),
  price_yearly: numeric('price_yearly', { precision: 10, scale: 2 }).notNull(),
  services_included: text('services_included').notNull(), // JSON array of service IDs
  max_bookings_per_month: integer('max_bookings_per_month').notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  display_order: integer('display_order').default(0).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// WhatsApp templates table
export const whatsappTemplatesTable = pgTable('whatsapp_templates', {
  id: serial('id').primaryKey(),
  template_key: text('template_key').notNull(),
  message_ar: text('message_ar').notNull(),
  message_en: text('message_en').notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Admin users table
export const adminUsersTable = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull(),
  password_hash: text('password_hash').notNull(),
  name: text('name').notNull(),
  last_login: timestamp('last_login'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Pricing rules table
export const pricingRulesTable = pgTable('pricing_rules', {
  id: serial('id').primaryKey(),
  rule_type: text('rule_type').notNull(), // 'distance_fee', 'surge_pricing'
  rule_config: text('rule_config').notNull(), // JSON configuration
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Relations
export const customersRelations = relations(customersTable, ({ many }) => ({
  bookings: many(bookingsTable)
}));

export const servicesRelations = relations(servicesTable, ({ many }) => ({
  bookings: many(bookingsTable)
}));

export const bookingsRelations = relations(bookingsTable, ({ one, many }) => ({
  customer: one(customersTable, {
    fields: [bookingsTable.customer_id],
    references: [customersTable.id]
  }),
  service: one(servicesTable, {
    fields: [bookingsTable.service_id],
    references: [servicesTable.id]
  }),
  bookingAddOns: many(bookingAddOnsTable)
}));

export const addOnsRelations = relations(addOnsTable, ({ many }) => ({
  bookingAddOns: many(bookingAddOnsTable)
}));

export const bookingAddOnsRelations = relations(bookingAddOnsTable, ({ one }) => ({
  booking: one(bookingsTable, {
    fields: [bookingAddOnsTable.booking_id],
    references: [bookingsTable.id]
  }),
  addOn: one(addOnsTable, {
    fields: [bookingAddOnsTable.add_on_id],
    references: [addOnsTable.id]
  })
}));

// TypeScript types for tables
export type Service = typeof servicesTable.$inferSelect;
export type NewService = typeof servicesTable.$inferInsert;

export type AddOn = typeof addOnsTable.$inferSelect;
export type NewAddOn = typeof addOnsTable.$inferInsert;

export type Customer = typeof customersTable.$inferSelect;
export type NewCustomer = typeof customersTable.$inferInsert;

export type Booking = typeof bookingsTable.$inferSelect;
export type NewBooking = typeof bookingsTable.$inferInsert;

export type BookingAddOn = typeof bookingAddOnsTable.$inferSelect;
export type NewBookingAddOn = typeof bookingAddOnsTable.$inferInsert;

export type ContentPage = typeof contentPagesTable.$inferSelect;
export type NewContentPage = typeof contentPagesTable.$inferInsert;

export type GalleryImage = typeof galleryImagesTable.$inferSelect;
export type NewGalleryImage = typeof galleryImagesTable.$inferInsert;

export type Testimonial = typeof testimonialsTable.$inferSelect;
export type NewTestimonial = typeof testimonialsTable.$inferInsert;

export type FAQ = typeof faqTable.$inferSelect;
export type NewFAQ = typeof faqTable.$inferInsert;

export type SubscriptionPlan = typeof subscriptionPlansTable.$inferSelect;
export type NewSubscriptionPlan = typeof subscriptionPlansTable.$inferInsert;

export type WhatsAppTemplate = typeof whatsappTemplatesTable.$inferSelect;
export type NewWhatsAppTemplate = typeof whatsappTemplatesTable.$inferInsert;

export type AdminUser = typeof adminUsersTable.$inferSelect;
export type NewAdminUser = typeof adminUsersTable.$inferInsert;

export type PricingRule = typeof pricingRulesTable.$inferSelect;
export type NewPricingRule = typeof pricingRulesTable.$inferInsert;

// Export all tables for use in queries
export const tables = {
  services: servicesTable,
  addOns: addOnsTable,
  customers: customersTable,
  bookings: bookingsTable,
  bookingAddOns: bookingAddOnsTable,
  contentPages: contentPagesTable,
  galleryImages: galleryImagesTable,
  testimonials: testimonialsTable,
  faqs: faqTable,
  subscriptionPlans: subscriptionPlansTable,
  whatsappTemplates: whatsappTemplatesTable,
  adminUsers: adminUsersTable,
  pricingRules: pricingRulesTable
};