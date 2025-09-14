import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  customersTable, 
  servicesTable, 
  addOnsTable, 
  bookingsTable, 
  bookingAddOnsTable,
  pricingRulesTable 
} from '../db/schema';
import { type CreateBookingInput } from '../schema';
import { createBooking } from '../handlers/create_booking';
import { eq } from 'drizzle-orm';

// Test data setup
const testService = {
  name_ar: 'خدمة تنظيف السيارة',
  name_en: 'Car Cleaning Service',
  description_ar: 'خدمة تنظيف شاملة للسيارة',
  description_en: 'Complete car cleaning service',
  base_price: '50.00',
  solo_price: '75.00',
  team_price: '100.00',
  estimated_duration: 120,
  is_active: true,
  display_order: 1
};

const testAddOn = {
  name_ar: 'تنظيف المحرك',
  name_en: 'Engine Cleaning',
  description_ar: 'تنظيف المحرك من الداخل',
  description_en: 'Internal engine cleaning',
  price: '25.00',
  estimated_duration: 30,
  is_active: true,
  display_order: 1
};

const testDistanceRule = {
  rule_type: 'distance_fee',
  rule_config: JSON.stringify({ per_km: 5, free_km: 10 }),
  is_active: true
};

const baseBookingInput: CreateBookingInput = {
  customer_name: 'Ahmed Ali',
  customer_phone: '+967771234567',
  customer_language: 'ar' as const,
  service_id: 1, // Will be set after service creation
  vehicle_type: 'sedan' as const,
  execution_type: 'solo' as const,
  scheduled_date: new Date('2024-01-20T10:00:00Z'),
  scheduled_time: '10:00',
  location_address: 'صنعاء، اليمن',
  location_lat: 15.3694,
  location_lng: 44.1910,
  location_notes: 'بجانب المسجد الكبير',
  distance_km: 5,
  payment_method: 'cash' as const
};

describe('createBooking', () => {
  let serviceId: number;
  let addOnId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create test service
    const serviceResult = await db.insert(servicesTable)
      .values(testService)
      .returning()
      .execute();
    serviceId = serviceResult[0].id;

    // Create test add-on
    const addOnResult = await db.insert(addOnsTable)
      .values(testAddOn)
      .returning()
      .execute();
    addOnId = addOnResult[0].id;

    // Create distance pricing rule
    await db.insert(pricingRulesTable)
      .values(testDistanceRule)
      .execute();
  });

  afterEach(resetDB);

  it('should create booking with new customer', async () => {
    const input = { ...baseBookingInput, service_id: serviceId };
    const result = await createBooking(input);

    // Verify booking fields
    expect(result.customer_id).toBeDefined();
    expect(result.service_id).toBe(serviceId);
    expect(result.vehicle_type).toBe('sedan');
    expect(result.execution_type).toBe('solo');
    expect(result.scheduled_date).toEqual(input.scheduled_date);
    expect(result.scheduled_time).toBe('10:00');
    expect(result.location_address).toBe('صنعاء، اليمن');
    expect(result.location_lat).toBe(15.3694);
    expect(result.location_lng).toBe(44.1910);
    expect(result.location_notes).toBe('بجانب المسجد الكبير');
    expect(result.distance_km).toBe(5);
    expect(result.payment_method).toBe('cash');
    expect(result.status).toBe('pending');
    expect(result.order_number).toMatch(/^967AS\d+/);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should calculate pricing correctly for solo execution', async () => {
    const input = { ...baseBookingInput, service_id: serviceId };
    const result = await createBooking(input);

    // Solo price = 75, no distance fee for 5km (under free 10km), no add-ons
    expect(result.base_price).toBe(75);
    expect(result.distance_fee).toBe(0);
    expect(result.total_price).toBe(75);
    expect(typeof result.base_price).toBe('number');
    expect(typeof result.distance_fee).toBe('number');
    expect(typeof result.total_price).toBe('number');
  });

  it('should calculate pricing correctly for team execution', async () => {
    const input = { 
      ...baseBookingInput, 
      service_id: serviceId,
      execution_type: 'team' as const
    };
    const result = await createBooking(input);

    // Team price = 100, no distance fee for 5km
    expect(result.base_price).toBe(100);
    expect(result.distance_fee).toBe(0);
    expect(result.total_price).toBe(100);
  });

  it('should calculate distance fee correctly', async () => {
    const input = { 
      ...baseBookingInput, 
      service_id: serviceId,
      distance_km: 15 // 5km over the free 10km
    };
    const result = await createBooking(input);

    // Solo price = 75, distance fee = 5km * 5 SAR = 25
    expect(result.base_price).toBe(75);
    expect(result.distance_fee).toBe(25);
    expect(result.total_price).toBe(100);
    expect(result.distance_km).toBe(15);
  });

  it('should create booking with add-ons', async () => {
    const input = { 
      ...baseBookingInput, 
      service_id: serviceId,
      add_on_ids: [addOnId]
    };
    const result = await createBooking(input);

    // Solo price = 75, add-on = 25, no distance fee
    expect(result.base_price).toBe(75);
    expect(result.distance_fee).toBe(0);
    expect(result.total_price).toBe(100);

    // Verify add-on was recorded
    const bookingAddOns = await db.select()
      .from(bookingAddOnsTable)
      .where(eq(bookingAddOnsTable.booking_id, result.id))
      .execute();

    expect(bookingAddOns).toHaveLength(1);
    expect(bookingAddOns[0].add_on_id).toBe(addOnId);
    expect(parseFloat(bookingAddOns[0].price)).toBe(25);
  });

  it('should handle existing customer correctly', async () => {
    // Create existing customer
    const existingCustomer = await db.insert(customersTable)
      .values({
        name: 'Old Name',
        phone: '+967771234567',
        whatsapp_verified: true,
        preferred_language: 'en'
      })
      .returning()
      .execute();

    const input = { ...baseBookingInput, service_id: serviceId };
    const result = await createBooking(input);

    // Should use existing customer but update the details
    expect(result.customer_id).toBe(existingCustomer[0].id);

    // Verify customer was updated
    const updatedCustomer = await db.select()
      .from(customersTable)
      .where(eq(customersTable.id, existingCustomer[0].id))
      .execute();

    expect(updatedCustomer[0].name).toBe('Ahmed Ali');
    expect(updatedCustomer[0].preferred_language).toBe('ar');
    expect(updatedCustomer[0].whatsapp_verified).toBe(true); // Should preserve this
  });

  it('should save booking to database correctly', async () => {
    const input = { ...baseBookingInput, service_id: serviceId };
    const result = await createBooking(input);

    const savedBooking = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, result.id))
      .execute();

    expect(savedBooking).toHaveLength(1);
    expect(savedBooking[0].order_number).toBe(result.order_number);
    expect(savedBooking[0].customer_id).toBe(result.customer_id);
    expect(savedBooking[0].service_id).toBe(serviceId);
    expect(parseFloat(savedBooking[0].total_price)).toBe(result.total_price);
  });

  it('should handle booking without optional fields', async () => {
    const input = {
      customer_name: 'Ali Hassan',
      customer_phone: '+967771234568',
      customer_language: 'en' as const,
      service_id: serviceId,
      vehicle_type: 'suv' as const,
      execution_type: 'team' as const,
      scheduled_date: new Date('2024-01-21T14:00:00Z'),
      scheduled_time: '14:00',
      location_address: 'Aden, Yemen',
      location_lat: 12.7794,
      location_lng: 45.0367,
      payment_method: 'transfer' as const
    };

    const result = await createBooking(input);

    expect(result.location_notes).toBeNull();
    expect(result.distance_km).toBeNull();
    expect(result.distance_fee).toBe(0);
    expect(result.total_price).toBe(100); // Team price only
  });

  it('should throw error for inactive service', async () => {
    // Create inactive service
    const inactiveService = await db.insert(servicesTable)
      .values({
        ...testService,
        is_active: false
      })
      .returning()
      .execute();

    const input = { 
      ...baseBookingInput, 
      service_id: inactiveService[0].id 
    };

    await expect(createBooking(input)).rejects.toThrow(/Service not found or inactive/i);
  });

  it('should throw error for non-existent service', async () => {
    const input = { 
      ...baseBookingInput, 
      service_id: 99999 
    };

    await expect(createBooking(input)).rejects.toThrow(/Service not found or inactive/i);
  });

  it('should handle complex pricing calculation', async () => {
    const input = { 
      ...baseBookingInput, 
      service_id: serviceId,
      execution_type: 'team' as const,
      distance_km: 20, // 10km over free limit
      add_on_ids: [addOnId]
    };
    const result = await createBooking(input);

    // Team price = 100, distance fee = 10km * 5 = 50, add-on = 25
    expect(result.base_price).toBe(100);
    expect(result.distance_fee).toBe(50);
    expect(result.total_price).toBe(175);
  });

  it('should generate unique order numbers', async () => {
    const input1 = { ...baseBookingInput, service_id: serviceId, customer_phone: '+967771111111' };
    const input2 = { ...baseBookingInput, service_id: serviceId, customer_phone: '+967772222222' };

    const result1 = await createBooking(input1);
    const result2 = await createBooking(input2);

    expect(result1.order_number).not.toBe(result2.order_number);
    expect(result1.order_number).toMatch(/^967AS\d+/);
    expect(result2.order_number).toMatch(/^967AS\d+/);
  });
});