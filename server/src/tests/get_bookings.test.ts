import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { bookingsTable, customersTable, servicesTable } from '../db/schema';
import { getBookings, getTodayBookings, getBookingsByStatus, getBookingByOrderNumber } from '../handlers/get_bookings';

describe('getBookings handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test data
  const createTestData = async () => {
    // Create customer
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '1234567890',
        preferred_language: 'en',
        whatsapp_verified: true
      })
      .returning()
      .execute();

    // Create service
    const serviceResult = await db.insert(servicesTable)
      .values({
        name_ar: 'خدمة تنظيف',
        name_en: 'Cleaning Service',
        description_ar: 'وصف الخدمة',
        description_en: 'Service description',
        base_price: '50.00',
        solo_price: '50.00',
        team_price: '80.00',
        estimated_duration: 120,
        is_active: true,
        display_order: 1
      })
      .returning()
      .execute();

    return {
      customerId: customerResult[0].id,
      serviceId: serviceResult[0].id
    };
  };

  describe('getBookings', () => {
    it('should return all bookings ordered by scheduled date and time', async () => {
      const { customerId, serviceId } = await createTestData();

      // Create multiple bookings with different dates
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const booking1 = await db.insert(bookingsTable)
        .values({
          order_number: 'ORD001',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'sedan',
          execution_type: 'solo',
          scheduled_date: today,
          scheduled_time: '09:00',
          location_address: 'Test Address 1',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '50.00',
          distance_fee: '10.00',
          total_price: '60.00',
          payment_method: 'cash',
          status: 'pending'
        })
        .returning()
        .execute();

      const booking2 = await db.insert(bookingsTable)
        .values({
          order_number: 'ORD002',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'suv',
          execution_type: 'team',
          scheduled_date: tomorrow,
          scheduled_time: '14:00',
          location_address: 'Test Address 2',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '80.00',
          distance_fee: '15.00',
          total_price: '95.00',
          payment_method: 'transfer',
          status: 'confirmed'
        })
        .returning()
        .execute();

      const results = await getBookings();

      expect(results).toHaveLength(2);
      // Should be ordered by scheduled_date desc, then scheduled_time desc
      expect(results[0].order_number).toBe('ORD002'); // Tomorrow's booking first
      expect(results[1].order_number).toBe('ORD001'); // Today's booking second

      // Verify numeric conversions
      expect(typeof results[0].base_price).toBe('number');
      expect(results[0].base_price).toBe(80);
      expect(typeof results[0].total_price).toBe('number');
      expect(results[0].total_price).toBe(95);
    });

    it('should return empty array when no bookings exist', async () => {
      const results = await getBookings();
      expect(results).toHaveLength(0);
    });
  });

  describe('getTodayBookings', () => {
    it('should return only today bookings ordered by scheduled time', async () => {
      const { customerId, serviceId } = await createTestData();

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Create bookings for different days
      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_YESTERDAY',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'sedan',
          execution_type: 'solo',
          scheduled_date: yesterday,
          scheduled_time: '10:00',
          location_address: 'Yesterday Address',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '50.00',
          distance_fee: '0.00',
          total_price: '50.00',
          payment_method: 'cash',
          status: 'completed'
        })
        .execute();

      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_TODAY_MORNING',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'sedan',
          execution_type: 'solo',
          scheduled_date: today,
          scheduled_time: '08:00',
          location_address: 'Today Morning Address',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '50.00',
          distance_fee: '5.00',
          total_price: '55.00',
          payment_method: 'cash',
          status: 'confirmed'
        })
        .execute();

      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_TODAY_AFTERNOON',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'suv',
          execution_type: 'team',
          scheduled_date: today,
          scheduled_time: '15:00',
          location_address: 'Today Afternoon Address',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '80.00',
          distance_fee: '10.00',
          total_price: '90.00',
          payment_method: 'transfer',
          status: 'pending'
        })
        .execute();

      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_TOMORROW',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'pickup',
          execution_type: 'solo',
          scheduled_date: tomorrow,
          scheduled_time: '12:00',
          location_address: 'Tomorrow Address',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '60.00',
          distance_fee: '8.00',
          total_price: '68.00',
          payment_method: 'cash',
          status: 'pending'
        })
        .execute();

      const results = await getTodayBookings();

      // Should only return today's bookings
      expect(results).toHaveLength(2);
      expect(results[0].order_number).toBe('ORD_TODAY_MORNING'); // 08:00 first
      expect(results[1].order_number).toBe('ORD_TODAY_AFTERNOON'); // 15:00 second

      // Verify numeric conversions
      results.forEach(booking => {
        expect(typeof booking.base_price).toBe('number');
        expect(typeof booking.distance_fee).toBe('number');
        expect(typeof booking.total_price).toBe('number');
      });
    });

    it('should return empty array when no today bookings exist', async () => {
      const { customerId, serviceId } = await createTestData();

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      // Create booking for yesterday
      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_YESTERDAY',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'sedan',
          execution_type: 'solo',
          scheduled_date: yesterday,
          scheduled_time: '10:00',
          location_address: 'Yesterday Address',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '50.00',
          distance_fee: '0.00',
          total_price: '50.00',
          payment_method: 'cash',
          status: 'completed'
        })
        .execute();

      const results = await getTodayBookings();
      expect(results).toHaveLength(0);
    });
  });

  describe('getBookingsByStatus', () => {
    it('should return bookings filtered by status', async () => {
      const { customerId, serviceId } = await createTestData();

      // Create bookings with different statuses
      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_PENDING_1',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'sedan',
          execution_type: 'solo',
          scheduled_date: new Date(),
          scheduled_time: '09:00',
          location_address: 'Test Address 1',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '50.00',
          distance_fee: '5.00',
          total_price: '55.00',
          payment_method: 'cash',
          status: 'pending'
        })
        .execute();

      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_CONFIRMED_1',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'suv',
          execution_type: 'team',
          scheduled_date: new Date(),
          scheduled_time: '10:00',
          location_address: 'Test Address 2',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '80.00',
          distance_fee: '10.00',
          total_price: '90.00',
          payment_method: 'transfer',
          status: 'confirmed'
        })
        .execute();

      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_PENDING_2',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'pickup',
          execution_type: 'solo',
          scheduled_date: new Date(),
          scheduled_time: '11:00',
          location_address: 'Test Address 3',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '60.00',
          distance_fee: '8.00',
          total_price: '68.00',
          payment_method: 'cash',
          status: 'pending'
        })
        .execute();

      const pendingBookings = await getBookingsByStatus('pending');
      const confirmedBookings = await getBookingsByStatus('confirmed');
      const completedBookings = await getBookingsByStatus('completed');

      expect(pendingBookings).toHaveLength(2);
      expect(confirmedBookings).toHaveLength(1);
      expect(completedBookings).toHaveLength(0);

      // Verify correct bookings are returned
      expect(pendingBookings[0].order_number).toBe('ORD_PENDING_2'); // Ordered by scheduled_date desc
      expect(pendingBookings[1].order_number).toBe('ORD_PENDING_1');
      expect(confirmedBookings[0].order_number).toBe('ORD_CONFIRMED_1');

      // Verify all have correct status
      pendingBookings.forEach(booking => {
        expect(booking.status).toBe('pending');
      });
      confirmedBookings.forEach(booking => {
        expect(booking.status).toBe('confirmed');
      });

      // Verify numeric conversions
      expect(typeof pendingBookings[0].total_price).toBe('number');
      expect(pendingBookings[0].total_price).toBe(68);
    });

    it('should return empty array when no bookings with specified status exist', async () => {
      const { customerId, serviceId } = await createTestData();

      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD_PENDING',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'sedan',
          execution_type: 'solo',
          scheduled_date: new Date(),
          scheduled_time: '09:00',
          location_address: 'Test Address',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '50.00',
          distance_fee: '0.00',
          total_price: '50.00',
          payment_method: 'cash',
          status: 'pending'
        })
        .execute();

      const completedBookings = await getBookingsByStatus('completed');
      expect(completedBookings).toHaveLength(0);
    });
  });

  describe('getBookingByOrderNumber', () => {
    it('should return booking by order number', async () => {
      const { customerId, serviceId } = await createTestData();

      const insertedBooking = await db.insert(bookingsTable)
        .values({
          order_number: 'ORD12345',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'sedan',
          execution_type: 'solo',
          scheduled_date: new Date(),
          scheduled_time: '14:00',
          location_address: 'Test Address',
          location_lat: 24.7136,
          location_lng: 46.6753,
          location_notes: 'Special instructions',
          distance_km: 5.5,
          base_price: '50.00',
          distance_fee: '10.00',
          total_price: '60.00',
          payment_method: 'cash',
          status: 'confirmed',
          notes: 'Customer notes'
        })
        .returning()
        .execute();

      const result = await getBookingByOrderNumber('ORD12345');

      expect(result).not.toBeNull();
      expect(result!.order_number).toBe('ORD12345');
      expect(result!.customer_id).toBe(customerId);
      expect(result!.service_id).toBe(serviceId);
      expect(result!.vehicle_type).toBe('sedan');
      expect(result!.execution_type).toBe('solo');
      expect(result!.location_address).toBe('Test Address');
      expect(result!.location_notes).toBe('Special instructions');
      expect(result!.distance_km).toBe(5.5);
      expect(result!.payment_method).toBe('cash');
      expect(result!.status).toBe('confirmed');
      expect(result!.notes).toBe('Customer notes');

      // Verify numeric conversions
      expect(typeof result!.base_price).toBe('number');
      expect(result!.base_price).toBe(50);
      expect(typeof result!.distance_fee).toBe('number');
      expect(result!.distance_fee).toBe(10);
      expect(typeof result!.total_price).toBe('number');
      expect(result!.total_price).toBe(60);

      // Verify dates
      expect(result!.created_at).toBeInstanceOf(Date);
      expect(result!.updated_at).toBeInstanceOf(Date);
      expect(result!.scheduled_date).toBeInstanceOf(Date);
    });

    it('should return null when booking with order number does not exist', async () => {
      const result = await getBookingByOrderNumber('NONEXISTENT');
      expect(result).toBeNull();
    });

    it('should handle case sensitivity correctly', async () => {
      const { customerId, serviceId } = await createTestData();

      await db.insert(bookingsTable)
        .values({
          order_number: 'ORD12345',
          customer_id: customerId,
          service_id: serviceId,
          vehicle_type: 'sedan',
          execution_type: 'solo',
          scheduled_date: new Date(),
          scheduled_time: '14:00',
          location_address: 'Test Address',
          location_lat: 24.7136,
          location_lng: 46.6753,
          base_price: '50.00',
          distance_fee: '0.00',
          total_price: '50.00',
          payment_method: 'cash',
          status: 'pending'
        })
        .execute();

      // Order numbers should be case sensitive
      const result1 = await getBookingByOrderNumber('ORD12345');
      const result2 = await getBookingByOrderNumber('ord12345');

      expect(result1).not.toBeNull();
      expect(result2).toBeNull();
    });
  });
});