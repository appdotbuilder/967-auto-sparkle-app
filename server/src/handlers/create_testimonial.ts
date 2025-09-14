import { db } from '../db';
import { testimonialsTable } from '../db/schema';
import { type CreateTestimonialInput, type Testimonial } from '../schema';

export const createTestimonial = async (input: CreateTestimonialInput): Promise<Testimonial> => {
  try {
    // Insert testimonial record
    const result = await db.insert(testimonialsTable)
      .values({
        customer_name: input.customer_name,
        rating: input.rating,
        comment_ar: input.comment_ar ?? null,
        comment_en: input.comment_en ?? null,
        is_featured: input.is_featured ?? false,
        is_active: input.is_active ?? true
      })
      .returning()
      .execute();

    const testimonial = result[0];
    return testimonial;
  } catch (error) {
    console.error('Testimonial creation failed:', error);
    throw error;
  }
};