import { db } from '../db';
import { testimonialsTable } from '../db/schema';
import { eq, desc } from 'drizzle-orm';
import { type Testimonial } from '../schema';

export const getTestimonials = async (): Promise<Testimonial[]> => {
  try {
    const results = await db.select()
      .from(testimonialsTable)
      .orderBy(desc(testimonialsTable.created_at))
      .execute();

    // Convert numeric fields and ensure proper types
    return results.map(testimonial => ({
      ...testimonial,
      rating: testimonial.rating // Already an integer, no conversion needed
    }));
  } catch (error) {
    console.error('Failed to fetch testimonials:', error);
    throw error;
  }
};

export const getFeaturedTestimonials = async (): Promise<Testimonial[]> => {
  try {
    const results = await db.select()
      .from(testimonialsTable)
      .where(
        eq(testimonialsTable.is_featured, true)
      )
      .orderBy(desc(testimonialsTable.created_at))
      .execute();

    return results.map(testimonial => ({
      ...testimonial,
      rating: testimonial.rating
    }));
  } catch (error) {
    console.error('Failed to fetch featured testimonials:', error);
    throw error;
  }
};

export const getActiveTestimonials = async (): Promise<Testimonial[]> => {
  try {
    const results = await db.select()
      .from(testimonialsTable)
      .where(
        eq(testimonialsTable.is_active, true)
      )
      .orderBy(desc(testimonialsTable.created_at))
      .execute();

    return results.map(testimonial => ({
      ...testimonial,
      rating: testimonial.rating
    }));
  } catch (error) {
    console.error('Failed to fetch active testimonials:', error);
    throw error;
  }
};