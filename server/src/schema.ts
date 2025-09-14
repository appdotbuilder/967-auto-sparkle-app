import { z } from 'zod';

// Enums
export const languageEnum = z.enum(['ar', 'en']);
export const vehicleTypeEnum = z.enum(['sedan', 'suv', 'pickup']);
export const bookingStatusEnum = z.enum(['pending', 'confirmed', 'in_progress', 'completed', 'cancelled']);
export const paymentMethodEnum = z.enum(['cash', 'transfer']);
export const contentStatusEnum = z.enum(['draft', 'published']);
export const serviceExecutionEnum = z.enum(['solo', 'team']);

// Base types
export type Language = z.infer<typeof languageEnum>;
export type VehicleType = z.infer<typeof vehicleTypeEnum>;
export type BookingStatus = z.infer<typeof bookingStatusEnum>;
export type PaymentMethod = z.infer<typeof paymentMethodEnum>;
export type ContentStatus = z.infer<typeof contentStatusEnum>;
export type ServiceExecution = z.infer<typeof serviceExecutionEnum>;

// Service schema
export const serviceSchema = z.object({
  id: z.number(),
  name_ar: z.string(),
  name_en: z.string(),
  description_ar: z.string(),
  description_en: z.string(),
  base_price: z.number(),
  solo_price: z.number(),
  team_price: z.number(),
  estimated_duration: z.number().int(),
  is_active: z.boolean(),
  display_order: z.number().int(),
  image_url: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Service = z.infer<typeof serviceSchema>;

// Add-on schema
export const addOnSchema = z.object({
  id: z.number(),
  name_ar: z.string(),
  name_en: z.string(),
  description_ar: z.string(),
  description_en: z.string(),
  price: z.number(),
  estimated_duration: z.number().int(),
  is_active: z.boolean(),
  display_order: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AddOn = z.infer<typeof addOnSchema>;

// Customer schema
export const customerSchema = z.object({
  id: z.number(),
  name: z.string(),
  phone: z.string(),
  whatsapp_verified: z.boolean(),
  preferred_language: languageEnum,
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Customer = z.infer<typeof customerSchema>;

// Booking schema
export const bookingSchema = z.object({
  id: z.number(),
  order_number: z.string(),
  customer_id: z.number(),
  service_id: z.number(),
  vehicle_type: vehicleTypeEnum,
  execution_type: serviceExecutionEnum,
  scheduled_date: z.coerce.date(),
  scheduled_time: z.string(),
  location_address: z.string(),
  location_lat: z.number(),
  location_lng: z.number(),
  location_notes: z.string().nullable(),
  distance_km: z.number().nullable(),
  base_price: z.number(),
  distance_fee: z.number(),
  total_price: z.number(),
  payment_method: paymentMethodEnum,
  status: bookingStatusEnum,
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Booking = z.infer<typeof bookingSchema>;

// Booking add-ons schema
export const bookingAddOnSchema = z.object({
  id: z.number(),
  booking_id: z.number(),
  add_on_id: z.number(),
  price: z.number(),
  created_at: z.coerce.date()
});

export type BookingAddOn = z.infer<typeof bookingAddOnSchema>;

// Content management schemas
export const contentPageSchema = z.object({
  id: z.number(),
  page_key: z.string(),
  section_key: z.string(),
  field_key: z.string(),
  content_ar: z.string().nullable(),
  content_en: z.string().nullable(),
  content_type: z.string(), // 'text', 'html', 'image_url', 'json'
  status: contentStatusEnum,
  version: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type ContentPage = z.infer<typeof contentPageSchema>;

// Gallery schema
export const galleryImageSchema = z.object({
  id: z.number(),
  title_ar: z.string().nullable(),
  title_en: z.string().nullable(),
  image_url: z.string(),
  before_image_url: z.string().nullable(),
  after_image_url: z.string().nullable(),
  category: z.string().nullable(),
  is_featured: z.boolean(),
  display_order: z.number().int(),
  created_at: z.coerce.date()
});

export type GalleryImage = z.infer<typeof galleryImageSchema>;

// Testimonial schema
export const testimonialSchema = z.object({
  id: z.number(),
  customer_name: z.string(),
  rating: z.number().int().min(1).max(5),
  comment_ar: z.string().nullable(),
  comment_en: z.string().nullable(),
  is_featured: z.boolean(),
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type Testimonial = z.infer<typeof testimonialSchema>;

// FAQ schema
export const faqSchema = z.object({
  id: z.number(),
  question_ar: z.string(),
  question_en: z.string(),
  answer_ar: z.string(),
  answer_en: z.string(),
  category: z.string().nullable(),
  display_order: z.number().int(),
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type FAQ = z.infer<typeof faqSchema>;

// Subscription plan schema
export const subscriptionPlanSchema = z.object({
  id: z.number(),
  name_ar: z.string(),
  name_en: z.string(),
  description_ar: z.string(),
  description_en: z.string(),
  price_monthly: z.number(),
  price_yearly: z.number(),
  services_included: z.string(), // JSON array of service IDs
  max_bookings_per_month: z.number().int(),
  is_active: z.boolean(),
  display_order: z.number().int(),
  created_at: z.coerce.date()
});

export type SubscriptionPlan = z.infer<typeof subscriptionPlanSchema>;

// WhatsApp template schema
export const whatsappTemplateSchema = z.object({
  id: z.number(),
  template_key: z.string(),
  message_ar: z.string(),
  message_en: z.string(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type WhatsAppTemplate = z.infer<typeof whatsappTemplateSchema>;

// Admin user schema
export const adminUserSchema = z.object({
  id: z.number(),
  email: z.string(),
  password_hash: z.string(),
  name: z.string(),
  last_login: z.coerce.date().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AdminUser = z.infer<typeof adminUserSchema>;

// Pricing rule schema
export const pricingRuleSchema = z.object({
  id: z.number(),
  rule_type: z.string(), // 'distance_fee', 'surge_pricing'
  rule_config: z.string(), // JSON configuration
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type PricingRule = z.infer<typeof pricingRuleSchema>;

// Input schemas for creating/updating
export const createServiceInputSchema = z.object({
  name_ar: z.string(),
  name_en: z.string(),
  description_ar: z.string(),
  description_en: z.string(),
  base_price: z.number().positive(),
  solo_price: z.number().positive(),
  team_price: z.number().positive(),
  estimated_duration: z.number().int().positive(),
  is_active: z.boolean().optional(),
  display_order: z.number().int().optional(),
  image_url: z.string().nullable().optional()
});

export type CreateServiceInput = z.infer<typeof createServiceInputSchema>;

export const updateServiceInputSchema = z.object({
  id: z.number(),
  name_ar: z.string().optional(),
  name_en: z.string().optional(),
  description_ar: z.string().optional(),
  description_en: z.string().optional(),
  base_price: z.number().positive().optional(),
  solo_price: z.number().positive().optional(),
  team_price: z.number().positive().optional(),
  estimated_duration: z.number().int().positive().optional(),
  is_active: z.boolean().optional(),
  display_order: z.number().int().optional(),
  image_url: z.string().nullable().optional()
});

export type UpdateServiceInput = z.infer<typeof updateServiceInputSchema>;

export const createBookingInputSchema = z.object({
  customer_name: z.string(),
  customer_phone: z.string(),
  customer_language: languageEnum,
  service_id: z.number(),
  add_on_ids: z.array(z.number()).optional(),
  vehicle_type: vehicleTypeEnum,
  execution_type: serviceExecutionEnum,
  scheduled_date: z.coerce.date(),
  scheduled_time: z.string(),
  location_address: z.string(),
  location_lat: z.number(),
  location_lng: z.number(),
  location_notes: z.string().nullable().optional(),
  distance_km: z.number().nullable().optional(),
  payment_method: paymentMethodEnum
});

export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;

export const updateBookingStatusInputSchema = z.object({
  id: z.number(),
  status: bookingStatusEnum,
  notes: z.string().nullable().optional()
});

export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusInputSchema>;

export const createContentInputSchema = z.object({
  page_key: z.string(),
  section_key: z.string(),
  field_key: z.string(),
  content_ar: z.string().nullable().optional(),
  content_en: z.string().nullable().optional(),
  content_type: z.string(),
  status: contentStatusEnum.optional()
});

export type CreateContentInput = z.infer<typeof createContentInputSchema>;

export const updateContentInputSchema = z.object({
  id: z.number(),
  content_ar: z.string().nullable().optional(),
  content_en: z.string().nullable().optional(),
  status: contentStatusEnum.optional()
});

export type UpdateContentInput = z.infer<typeof updateContentInputSchema>;

export const createTestimonialInputSchema = z.object({
  customer_name: z.string(),
  rating: z.number().int().min(1).max(5),
  comment_ar: z.string().nullable().optional(),
  comment_en: z.string().nullable().optional(),
  is_featured: z.boolean().optional(),
  is_active: z.boolean().optional()
});

export type CreateTestimonialInput = z.infer<typeof createTestimonialInputSchema>;

export const adminLoginInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export type AdminLoginInput = z.infer<typeof adminLoginInputSchema>;