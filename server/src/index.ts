import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createServiceInputSchema,
  updateServiceInputSchema,
  createBookingInputSchema,
  updateBookingStatusInputSchema,
  createContentInputSchema,
  updateContentInputSchema,
  createTestimonialInputSchema,
  adminLoginInputSchema,
  languageEnum,
  bookingStatusEnum
} from './schema';

// Import handlers
import { createService } from './handlers/create_service';
import { getServices, getActiveServices } from './handlers/get_services';
import { updateService } from './handlers/update_service';
import { deleteService } from './handlers/delete_service';
import { createBooking } from './handlers/create_booking';
import { getBookings, getTodayBookings, getBookingsByStatus, getBookingByOrderNumber } from './handlers/get_bookings';
import { updateBookingStatus } from './handlers/update_booking_status';
import { createContent } from './handlers/create_content';
import { getContentByPage, getPublishedContent, getContentForAdmin, getLocalizedContent } from './handlers/get_content';
import { updateContent, publishContent } from './handlers/update_content';
import { createTestimonial } from './handlers/create_testimonial';
import { getTestimonials, getFeaturedTestimonials, getActiveTestimonials } from './handlers/get_testimonials';
import { getGalleryImages, getFeaturedGalleryImages, getGalleryImagesByCategory } from './handlers/get_gallery';
import { getFAQs, getActiveFAQs, getFAQsByCategory } from './handlers/get_faqs';
import { loginAdmin, getAdminByEmail, createAdminUser } from './handlers/admin_auth';
import { getSubscriptionPlans, getActiveSubscriptionPlans } from './handlers/get_subscriptions';
import { getPricingRules, getActivePricingRules, calculateBookingPrice } from './handlers/get_pricing_rules';
import { getWhatsAppTemplates, getActiveWhatsAppTemplates, getWhatsAppTemplate, sendWhatsAppMessage } from './handlers/get_whatsapp_templates';
import { getAddOns, getActiveAddOns } from './handlers/get_add_ons';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Service management routes
  createService: publicProcedure
    .input(createServiceInputSchema)
    .mutation(({ input }) => createService(input)),

  getServices: publicProcedure
    .query(() => getServices()),

  getActiveServices: publicProcedure
    .query(() => getActiveServices()),

  updateService: publicProcedure
    .input(updateServiceInputSchema)
    .mutation(({ input }) => updateService(input)),

  deleteService: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteService(input.id)),

  // Add-on management routes
  getAddOns: publicProcedure
    .query(() => getAddOns()),

  getActiveAddOns: publicProcedure
    .query(() => getActiveAddOns()),

  // Booking management routes
  createBooking: publicProcedure
    .input(createBookingInputSchema)
    .mutation(({ input }) => createBooking(input)),

  getBookings: publicProcedure
    .query(() => getBookings()),

  getTodayBookings: publicProcedure
    .query(() => getTodayBookings()),

  getBookingsByStatus: publicProcedure
    .input(z.object({ status: bookingStatusEnum }))
    .query(({ input }) => getBookingsByStatus(input.status)),

  getBookingByOrderNumber: publicProcedure
    .input(z.object({ orderNumber: z.string() }))
    .query(({ input }) => getBookingByOrderNumber(input.orderNumber)),

  updateBookingStatus: publicProcedure
    .input(updateBookingStatusInputSchema)
    .mutation(({ input }) => updateBookingStatus(input)),

  // Content management routes
  createContent: publicProcedure
    .input(createContentInputSchema)
    .mutation(({ input }) => createContent(input)),

  getContentByPage: publicProcedure
    .input(z.object({ pageKey: z.string() }))
    .query(({ input }) => getContentByPage(input.pageKey)),

  getPublishedContent: publicProcedure
    .query(() => getPublishedContent()),

  getContentForAdmin: publicProcedure
    .query(() => getContentForAdmin()),

  getLocalizedContent: publicProcedure
    .input(z.object({ 
      pageKey: z.string(),
      language: languageEnum 
    }))
    .query(({ input }) => getLocalizedContent(input.pageKey, input.language)),

  updateContent: publicProcedure
    .input(updateContentInputSchema)
    .mutation(({ input }) => updateContent(input)),

  publishContent: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => publishContent(input.id)),

  // Testimonial management routes
  createTestimonial: publicProcedure
    .input(createTestimonialInputSchema)
    .mutation(({ input }) => createTestimonial(input)),

  getTestimonials: publicProcedure
    .query(() => getTestimonials()),

  getFeaturedTestimonials: publicProcedure
    .query(() => getFeaturedTestimonials()),

  getActiveTestimonials: publicProcedure
    .query(() => getActiveTestimonials()),

  // Gallery management routes
  getGalleryImages: publicProcedure
    .query(() => getGalleryImages()),

  getFeaturedGalleryImages: publicProcedure
    .query(() => getFeaturedGalleryImages()),

  getGalleryImagesByCategory: publicProcedure
    .input(z.object({ category: z.string() }))
    .query(({ input }) => getGalleryImagesByCategory(input.category)),

  // FAQ management routes
  getFAQs: publicProcedure
    .query(() => getFAQs()),

  getActiveFAQs: publicProcedure
    .query(() => getActiveFAQs()),

  getFAQsByCategory: publicProcedure
    .input(z.object({ category: z.string() }))
    .query(({ input }) => getFAQsByCategory(input.category)),

  // Admin authentication routes
  loginAdmin: publicProcedure
    .input(adminLoginInputSchema)
    .mutation(({ input }) => loginAdmin(input)),

  getAdminByEmail: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .query(({ input }) => getAdminByEmail(input.email)),

  createAdminUser: publicProcedure
    .input(z.object({
      email: z.string().email(),
      password: z.string().min(6),
      name: z.string()
    }))
    .mutation(({ input }) => createAdminUser(input.email, input.password, input.name)),

  // Subscription management routes
  getSubscriptionPlans: publicProcedure
    .query(() => getSubscriptionPlans()),

  getActiveSubscriptionPlans: publicProcedure
    .query(() => getActiveSubscriptionPlans()),

  // Pricing management routes
  getPricingRules: publicProcedure
    .query(() => getPricingRules()),

  getActivePricingRules: publicProcedure
    .query(() => getActivePricingRules()),

  calculateBookingPrice: publicProcedure
    .input(z.object({
      serviceId: z.number(),
      executionType: z.enum(['solo', 'team']),
      vehicleType: z.enum(['sedan', 'suv', 'pickup']),
      distanceKm: z.number().optional(),
      addOnIds: z.array(z.number()).optional()
    }))
    .query(({ input }) => calculateBookingPrice(
      input.serviceId,
      input.executionType,
      input.vehicleType,
      input.distanceKm,
      input.addOnIds
    )),

  // WhatsApp management routes
  getWhatsAppTemplates: publicProcedure
    .query(() => getWhatsAppTemplates()),

  getActiveWhatsAppTemplates: publicProcedure
    .query(() => getActiveWhatsAppTemplates()),

  getWhatsAppTemplate: publicProcedure
    .input(z.object({
      templateKey: z.string(),
      language: languageEnum
    }))
    .query(({ input }) => getWhatsAppTemplate(input.templateKey, input.language)),

  sendWhatsAppMessage: publicProcedure
    .input(z.object({
      phoneNumber: z.string(),
      templateKey: z.string(),
      language: languageEnum,
      variables: z.record(z.string())
    }))
    .mutation(({ input }) => sendWhatsAppMessage(
      input.phoneNumber,
      input.templateKey,
      input.language,
      input.variables
    )),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`967 Auto Sparkle TRPC server listening at port: ${port}`);
}

start();