import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { bookingsTable, customersTable, servicesTable } from '../db/schema';
import { type UpdateBookingStatusInput } from '../schema';
import { updateBookingStatus } from '../handlers/update_booking_status';
import { eq } from 'drizzle-orm';

describe('updateBookingStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test data
  const createTestBooking = async () => {
    // Create customer first
    const customerResult = await db.insert(customersTable)
      .values({
        name: 'Test Customer',
        phone: '+966501234567',
        whatsapp_verified: true,
        preferred_language: 'ar'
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
        base_price: '99.99',
        solo_price: '99.99',
        team_price: '149.99',
        estimated_duration: 60,
        is_active: true,
        display_order: 1
      })
      .returning()
      .execute();

    // Create booking
    const bookingResult = await db.insert(bookingsTable)
      .values({
        order_number: 'ORD001',
        customer_id: customerResult[0].id,
        service_id: serviceResult[0].id,
        vehicle_type: 'sedan',
        execution_type: 'solo',
        scheduled_date: new Date('2024-01-15'),
        scheduled_time: '10:00',
        location_address: 'Test Address',
        location_lat: 24.7136,
        location_lng: 46.6753,
        location_notes: 'Test notes',
        distance_km: 5.5,
        base_price: '99.99',
        distance_fee: '10.00',
        total_price: '109.99',
        payment_method: 'cash',
        status: 'pending'
      })
      .returning()
      .execute();

    return bookingResult[0];
  };

  it('should update booking status successfully', async () => {
    const booking = await createTestBooking();

    const input: UpdateBookingStatusInput = {
      id: booking.id,
      status: 'confirmed'
    };

    const result = await updateBookingStatus(input);

    expect(result.id).toEqual(booking.id);
    expect(result.status).toEqual('confirmed');
    expect(result.order_number).toEqual('ORD001');
    expect(result.customer_id).toEqual(booking.customer_id);
    expect(result.service_id).toEqual(booking.service_id);
    expect(result.vehicle_type).toEqual('sedan');
    expect(result.execution_type).toEqual('solo');
    expect(result.location_address).toEqual('Test Address');
    expect(result.location_lat).toEqual(24.7136);
    expect(result.location_lng).toEqual(46.6753);
    expect(result.location_notes).toEqual('Test notes');
    expect(result.distance_km).toEqual(5.5);
    expect(result.payment_method).toEqual('cash');
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify numeric fields are properly converted
    expect(typeof result.base_price).toBe('number');
    expect(typeof result.distance_fee).toBe('number');
    expect(typeof result.total_price).toBe('number');
    expect(result.base_price).toEqual(99.99);
    expect(result.distance_fee).toEqual(10.00);
    expect(result.total_price).toEqual(109.99);
  });

  it('should update booking status with notes', async () => {
    const booking = await createTestBooking();

    const input: UpdateBookingStatusInput = {
      id: booking.id,
      status: 'cancelled',
      notes: 'Customer requested cancellation'
    };

    const result = await updateBookingStatus(input);

    expect(result.id).toEqual(booking.id);
    expect(result.status).toEqual('cancelled');
    expect(result.notes).toEqual('Customer requested cancellation');
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update booking to in_progress status', async () => {
    const booking = await createTestBooking();

    const input: UpdateBookingStatusInput = {
      id: booking.id,
      status: 'in_progress',
      notes: 'Service started'
    };

    const result = await updateBookingStatus(input);

    expect(result.id).toEqual(booking.id);
    expect(result.status).toEqual('in_progress');
    expect(result.notes).toEqual('Service started');
  });

  it('should update booking to completed status', async () => {
    const booking = await createTestBooking();

    const input: UpdateBookingStatusInput = {
      id: booking.id,
      status: 'completed',
      notes: 'Service completed successfully'
    };

    const result = await updateBookingStatus(input);

    expect(result.id).toEqual(booking.id);
    expect(result.status).toEqual('completed');
    expect(result.notes).toEqual('Service completed successfully');
  });

  it('should save updated booking to database', async () => {
    const booking = await createTestBooking();

    const input: UpdateBookingStatusInput = {
      id: booking.id,
      status: 'confirmed',
      notes: 'Booking confirmed by admin'
    };

    await updateBookingStatus(input);

    // Verify the update was persisted to database
    const updatedBookings = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, booking.id))
      .execute();

    expect(updatedBookings).toHaveLength(1);
    const updatedBooking = updatedBookings[0];
    expect(updatedBooking.status).toEqual('confirmed');
    expect(updatedBooking.notes).toEqual('Booking confirmed by admin');
    expect(updatedBooking.updated_at).toBeInstanceOf(Date);
    
    // Verify updated_at was actually changed
    expect(updatedBooking.updated_at.getTime()).toBeGreaterThan(booking.updated_at.getTime());
  });

  it('should handle null notes correctly', async () => {
    const booking = await createTestBooking();

    const input: UpdateBookingStatusInput = {
      id: booking.id,
      status: 'confirmed'
      // notes is undefined
    };

    const result = await updateBookingStatus(input);

    expect(result.id).toEqual(booking.id);
    expect(result.status).toEqual('confirmed');
    expect(result.notes).toBeNull();
  });

  it('should throw error when booking not found', async () => {
    const input: UpdateBookingStatusInput = {
      id: 999999,
      status: 'confirmed'
    };

    expect(updateBookingStatus(input)).rejects.toThrow(/Booking with id 999999 not found/i);
  });

  it('should handle all valid booking statuses', async () => {
    const booking = await createTestBooking();

    const statuses: Array<{ status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled', notes: string }> = [
      { status: 'pending', notes: 'Back to pending' },
      { status: 'confirmed', notes: 'Confirmed by admin' },
      { status: 'in_progress', notes: 'Service in progress' },
      { status: 'completed', notes: 'Service completed' },
      { status: 'cancelled', notes: 'Cancelled by customer' }
    ];

    for (const testCase of statuses) {
      const input: UpdateBookingStatusInput = {
        id: booking.id,
        status: testCase.status,
        notes: testCase.notes
      };

      const result = await updateBookingStatus(input);

      expect(result.id).toEqual(booking.id);
      expect(result.status).toEqual(testCase.status);
      expect(result.notes).toEqual(testCase.notes);
      expect(result.updated_at).toBeInstanceOf(Date);
    }
  });
});