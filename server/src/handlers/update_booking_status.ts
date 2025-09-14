import { db } from '../db';
import { bookingsTable } from '../db/schema';
import { type UpdateBookingStatusInput, type Booking } from '../schema';
import { eq } from 'drizzle-orm';

export const updateBookingStatus = async (input: UpdateBookingStatusInput): Promise<Booking> => {
  try {
    // Update booking status and notes with current timestamp
    const result = await db.update(bookingsTable)
      .set({
        status: input.status,
        notes: input.notes ?? null,
        updated_at: new Date()
      })
      .where(eq(bookingsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Booking with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const booking = result[0];
    return {
      ...booking,
      base_price: parseFloat(booking.base_price),
      distance_fee: parseFloat(booking.distance_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Booking status update failed:', error);
    throw error;
  }
};