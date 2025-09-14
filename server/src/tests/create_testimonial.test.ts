import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { testimonialsTable } from '../db/schema';
import { type CreateTestimonialInput } from '../schema';
import { createTestimonial } from '../handlers/create_testimonial';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateTestimonialInput = {
  customer_name: 'Ahmed Al-Rashid',
  rating: 5,
  comment_ar: 'خدمة ممتازة وسيارة نظيفة جداً',
  comment_en: 'Excellent service and very clean car',
  is_featured: true,
  is_active: true
};

describe('createTestimonial', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a testimonial with all fields', async () => {
    const result = await createTestimonial(testInput);

    // Basic field validation
    expect(result.customer_name).toEqual('Ahmed Al-Rashid');
    expect(result.rating).toEqual(5);
    expect(result.comment_ar).toEqual('خدمة ممتازة وسيارة نظيفة جداً');
    expect(result.comment_en).toEqual('Excellent service and very clean car');
    expect(result.is_featured).toEqual(true);
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save testimonial to database', async () => {
    const result = await createTestimonial(testInput);

    // Query using proper drizzle syntax
    const testimonials = await db.select()
      .from(testimonialsTable)
      .where(eq(testimonialsTable.id, result.id))
      .execute();

    expect(testimonials).toHaveLength(1);
    const dbTestimonial = testimonials[0];
    expect(dbTestimonial.customer_name).toEqual('Ahmed Al-Rashid');
    expect(dbTestimonial.rating).toEqual(5);
    expect(dbTestimonial.comment_ar).toEqual('خدمة ممتازة وسيارة نظيفة جداً');
    expect(dbTestimonial.comment_en).toEqual('Excellent service and very clean car');
    expect(dbTestimonial.is_featured).toEqual(true);
    expect(dbTestimonial.is_active).toEqual(true);
    expect(dbTestimonial.created_at).toBeInstanceOf(Date);
  });

  it('should create testimonial with minimal fields', async () => {
    const minimalInput: CreateTestimonialInput = {
      customer_name: 'Sara Mohammed',
      rating: 4
    };

    const result = await createTestimonial(minimalInput);

    // Basic field validation
    expect(result.customer_name).toEqual('Sara Mohammed');
    expect(result.rating).toEqual(4);
    expect(result.comment_ar).toBeNull();
    expect(result.comment_en).toBeNull();
    expect(result.is_featured).toEqual(false); // Default value
    expect(result.is_active).toEqual(true); // Default value
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create testimonial with only Arabic comment', async () => {
    const arabicOnlyInput: CreateTestimonialInput = {
      customer_name: 'Omar Hassan',
      rating: 3,
      comment_ar: 'خدمة جيدة ولكن يمكن تحسينها',
      is_featured: false,
      is_active: true
    };

    const result = await createTestimonial(arabicOnlyInput);

    expect(result.customer_name).toEqual('Omar Hassan');
    expect(result.rating).toEqual(3);
    expect(result.comment_ar).toEqual('خدمة جيدة ولكن يمكن تحسينها');
    expect(result.comment_en).toBeNull();
    expect(result.is_featured).toEqual(false);
    expect(result.is_active).toEqual(true);
  });

  it('should create testimonial with only English comment', async () => {
    const englishOnlyInput: CreateTestimonialInput = {
      customer_name: 'John Smith',
      rating: 4,
      comment_en: 'Good service, professional team',
      is_featured: true
    };

    const result = await createTestimonial(englishOnlyInput);

    expect(result.customer_name).toEqual('John Smith');
    expect(result.rating).toEqual(4);
    expect(result.comment_ar).toBeNull();
    expect(result.comment_en).toEqual('Good service, professional team');
    expect(result.is_featured).toEqual(true);
    expect(result.is_active).toEqual(true); // Default value
  });

  it('should handle different rating values', async () => {
    const ratings = [1, 2, 3, 4, 5];
    
    for (const rating of ratings) {
      const input: CreateTestimonialInput = {
        customer_name: `Customer ${rating}`,
        rating: rating
      };

      const result = await createTestimonial(input);
      expect(result.rating).toEqual(rating);
      expect(result.customer_name).toEqual(`Customer ${rating}`);
    }
  });

  it('should create inactive testimonial', async () => {
    const inactiveInput: CreateTestimonialInput = {
      customer_name: 'Test Customer',
      rating: 3,
      comment_en: 'Average service',
      is_active: false,
      is_featured: false
    };

    const result = await createTestimonial(inactiveInput);

    expect(result.is_active).toEqual(false);
    expect(result.is_featured).toEqual(false);
    expect(result.customer_name).toEqual('Test Customer');
    expect(result.rating).toEqual(3);
  });

  it('should create featured testimonial', async () => {
    const featuredInput: CreateTestimonialInput = {
      customer_name: 'VIP Customer',
      rating: 5,
      comment_ar: 'أفضل خدمة في المدينة',
      comment_en: 'Best service in the city',
      is_featured: true,
      is_active: true
    };

    const result = await createTestimonial(featuredInput);

    expect(result.is_featured).toEqual(true);
    expect(result.is_active).toEqual(true);
    expect(result.rating).toEqual(5);

    // Verify in database
    const dbTestimonials = await db.select()
      .from(testimonialsTable)
      .where(eq(testimonialsTable.id, result.id))
      .execute();

    expect(dbTestimonials[0].is_featured).toEqual(true);
    expect(dbTestimonials[0].is_active).toEqual(true);
  });

  it('should handle null comments explicitly', async () => {
    const nullCommentsInput: CreateTestimonialInput = {
      customer_name: 'Silent Customer',
      rating: 4,
      comment_ar: null,
      comment_en: null,
      is_featured: false,
      is_active: true
    };

    const result = await createTestimonial(nullCommentsInput);

    expect(result.comment_ar).toBeNull();
    expect(result.comment_en).toBeNull();
    expect(result.customer_name).toEqual('Silent Customer');
    expect(result.rating).toEqual(4);
  });
});