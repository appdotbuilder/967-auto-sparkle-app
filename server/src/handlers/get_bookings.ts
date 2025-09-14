import { db } from '../db';
import { bookingsTable, customersTable, servicesTable, bookingAddOnsTable, addOnsTable } from '../db/schema';
import { type Booking, type BookingStatus } from '../schema';
import { eq, desc, and, gte, lte } from 'drizzle-orm';

export const getBookings = async (): Promise<Booking[]> => {
  try {
    const results = await db.select()
      .from(bookingsTable)
      .orderBy(desc(bookingsTable.scheduled_date), desc(bookingsTable.scheduled_time))
      .execute();

    return results.map(booking => ({
      ...booking,
      base_price: parseFloat(booking.base_price),
      distance_fee: parseFloat(booking.distance_fee),
      total_price: parseFloat(booking.total_price)
    }));
  } catch (error) {
    console.error('Failed to get bookings:', error);
    throw error;
  }
};

export const getTodayBookings = async (): Promise<Booking[]> => {
  try {
    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const results = await db.select()
      .from(bookingsTable)
      .where(and(
        gte(bookingsTable.scheduled_date, startOfDay),
        lte(bookingsTable.scheduled_date, endOfDay)
      ))
      .orderBy(bookingsTable.scheduled_time)
      .execute();

    return results.map(booking => ({
      ...booking,
      base_price: parseFloat(booking.base_price),
      distance_fee: parseFloat(booking.distance_fee),
      total_price: parseFloat(booking.total_price)
    }));
  } catch (error) {
    console.error('Failed to get today bookings:', error);
    throw error;
  }
};

export const getBookingsByStatus = async (status: BookingStatus): Promise<Booking[]> => {
  try {
    const results = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.status, status))
      .orderBy(desc(bookingsTable.scheduled_date), desc(bookingsTable.scheduled_time))
      .execute();

    return results.map(booking => ({
      ...booking,
      base_price: parseFloat(booking.base_price),
      distance_fee: parseFloat(booking.distance_fee),
      total_price: parseFloat(booking.total_price)
    }));
  } catch (error) {
    console.error('Failed to get bookings by status:', error);
    throw error;
  }
};

export const getBookingByOrderNumber = async (orderNumber: string): Promise<Booking | null> => {
  try {
    const results = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.order_number, orderNumber))
      .limit(1)
      .execute();

    if (results.length === 0) {
      return null;
    }

    const booking = results[0];
    return {
      ...booking,
      base_price: parseFloat(booking.base_price),
      distance_fee: parseFloat(booking.distance_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Failed to get booking by order number:', error);
    throw error;
  }
};