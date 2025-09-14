import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { testimonialsTable } from '../db/schema';
import { getTestimonials, getFeaturedTestimonials, getActiveTestimonials } from '../handlers/get_testimonials';

// Test data for testimonials
const testTestimonials = [
  {
    customer_name: 'Ahmed Al-Rashid',
    rating: 5,
    comment_ar: 'خدمة ممتازة جداً',
    comment_en: 'Excellent service',
    is_featured: true,
    is_active: true
  },
  {
    customer_name: 'Sarah Mohammed',
    rating: 4,
    comment_ar: 'جيدة',
    comment_en: 'Good service',
    is_featured: false,
    is_active: true
  },
  {
    customer_name: 'Omar Hassan',
    rating: 5,
    comment_ar: 'رائع',
    comment_en: 'Amazing',
    is_featured: true,
    is_active: false
  },
  {
    customer_name: 'Layla Ahmad',
    rating: 3,
    comment_ar: 'مقبول',
    comment_en: 'Acceptable',
    is_featured: false,
    is_active: false
  },
  {
    customer_name: 'Khalid Ali',
    rating: 5,
    comment_ar: 'ممتاز',
    comment_en: 'Excellent',
    is_featured: true,
    is_active: true
  }
];

describe('getTestimonials', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all testimonials ordered by creation date', async () => {
    // Create test testimonials
    await db.insert(testimonialsTable)
      .values(testTestimonials)
      .execute();

    const result = await getTestimonials();

    // Should return all testimonials
    expect(result).toHaveLength(5);

    // Verify all testimonials are included regardless of status
    const customerNames = result.map(t => t.customer_name);
    expect(customerNames).toContain('Ahmed Al-Rashid');
    expect(customerNames).toContain('Sarah Mohammed');
    expect(customerNames).toContain('Omar Hassan'); // inactive
    expect(customerNames).toContain('Layla Ahmad'); // inactive, not featured
    expect(customerNames).toContain('Khalid Ali');

    // Verify data integrity
    result.forEach(testimonial => {
      expect(testimonial.id).toBeDefined();
      expect(testimonial.customer_name).toBeDefined();
      expect(typeof testimonial.rating).toBe('number');
      expect(testimonial.rating).toBeGreaterThanOrEqual(1);
      expect(testimonial.rating).toBeLessThanOrEqual(5);
      expect(typeof testimonial.is_featured).toBe('boolean');
      expect(typeof testimonial.is_active).toBe('boolean');
      expect(testimonial.created_at).toBeInstanceOf(Date);
    });

    // Verify ordering (most recent first)
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].created_at >= result[i].created_at).toBe(true);
    }
  });

  it('should return empty array when no testimonials exist', async () => {
    const result = await getTestimonials();
    expect(result).toHaveLength(0);
  });

  it('should handle testimonials with null comments', async () => {
    await db.insert(testimonialsTable)
      .values([{
        customer_name: 'Test User',
        rating: 4,
        comment_ar: null,
        comment_en: null,
        is_featured: false,
        is_active: true
      }])
      .execute();

    const result = await getTestimonials();

    expect(result).toHaveLength(1);
    expect(result[0].comment_ar).toBeNull();
    expect(result[0].comment_en).toBeNull();
    expect(result[0].customer_name).toBe('Test User');
    expect(result[0].rating).toBe(4);
  });
});

describe('getFeaturedTestimonials', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return only featured testimonials', async () => {
    // Create test testimonials
    await db.insert(testimonialsTable)
      .values(testTestimonials)
      .execute();

    const result = await getFeaturedTestimonials();

    // Should return only featured testimonials (including inactive ones)
    expect(result).toHaveLength(3);

    const customerNames = result.map(t => t.customer_name);
    expect(customerNames).toContain('Ahmed Al-Rashid'); // featured & active
    expect(customerNames).toContain('Omar Hassan'); // featured but inactive
    expect(customerNames).toContain('Khalid Ali'); // featured & active

    // Should not contain non-featured testimonials
    expect(customerNames).not.toContain('Sarah Mohammed');
    expect(customerNames).not.toContain('Layla Ahmad');

    // Verify all returned testimonials are featured
    result.forEach(testimonial => {
      expect(testimonial.is_featured).toBe(true);
    });

    // Verify ordering (most recent first)
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].created_at >= result[i].created_at).toBe(true);
    }
  });

  it('should return empty array when no featured testimonials exist', async () => {
    // Create non-featured testimonials
    await db.insert(testimonialsTable)
      .values([{
        customer_name: 'Non Featured User',
        rating: 5,
        comment_ar: 'تعليق',
        comment_en: 'Comment',
        is_featured: false,
        is_active: true
      }])
      .execute();

    const result = await getFeaturedTestimonials();
    expect(result).toHaveLength(0);
  });

  it('should include inactive featured testimonials', async () => {
    await db.insert(testimonialsTable)
      .values([{
        customer_name: 'Inactive Featured User',
        rating: 5,
        comment_ar: 'تعليق رائع',
        comment_en: 'Great comment',
        is_featured: true,
        is_active: false
      }])
      .execute();

    const result = await getFeaturedTestimonials();

    expect(result).toHaveLength(1);
    expect(result[0].customer_name).toBe('Inactive Featured User');
    expect(result[0].is_featured).toBe(true);
    expect(result[0].is_active).toBe(false);
  });
});

describe('getActiveTestimonials', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return only active testimonials', async () => {
    // Create test testimonials
    await db.insert(testimonialsTable)
      .values(testTestimonials)
      .execute();

    const result = await getActiveTestimonials();

    // Should return only active testimonials
    expect(result).toHaveLength(3);

    const customerNames = result.map(t => t.customer_name);
    expect(customerNames).toContain('Ahmed Al-Rashid'); // active & featured
    expect(customerNames).toContain('Sarah Mohammed'); // active but not featured
    expect(customerNames).toContain('Khalid Ali'); // active & featured

    // Should not contain inactive testimonials
    expect(customerNames).not.toContain('Omar Hassan');
    expect(customerNames).not.toContain('Layla Ahmad');

    // Verify all returned testimonials are active
    result.forEach(testimonial => {
      expect(testimonial.is_active).toBe(true);
    });

    // Verify ordering (most recent first)
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].created_at >= result[i].created_at).toBe(true);
    }
  });

  it('should return empty array when no active testimonials exist', async () => {
    // Create inactive testimonials
    await db.insert(testimonialsTable)
      .values([{
        customer_name: 'Inactive User',
        rating: 3,
        comment_ar: 'تعليق',
        comment_en: 'Comment',
        is_featured: false,
        is_active: false
      }])
      .execute();

    const result = await getActiveTestimonials();
    expect(result).toHaveLength(0);
  });

  it('should include both featured and non-featured active testimonials', async () => {
    await db.insert(testimonialsTable)
      .values([
        {
          customer_name: 'Active Featured User',
          rating: 5,
          comment_ar: 'ممتاز',
          comment_en: 'Excellent',
          is_featured: true,
          is_active: true
        },
        {
          customer_name: 'Active Non-Featured User',
          rating: 4,
          comment_ar: 'جيد',
          comment_en: 'Good',
          is_featured: false,
          is_active: true
        }
      ])
      .execute();

    const result = await getActiveTestimonials();

    expect(result).toHaveLength(2);
    
    const customerNames = result.map(t => t.customer_name);
    expect(customerNames).toContain('Active Featured User');
    expect(customerNames).toContain('Active Non-Featured User');

    // Verify all are active
    result.forEach(testimonial => {
      expect(testimonial.is_active).toBe(true);
    });
  });

  it('should handle various rating values correctly', async () => {
    const ratingsData = [1, 2, 3, 4, 5].map(rating => ({
      customer_name: `User Rating ${rating}`,
      rating,
      comment_ar: `تقييم ${rating}`,
      comment_en: `Rating ${rating}`,
      is_featured: false,
      is_active: true
    }));

    await db.insert(testimonialsTable)
      .values(ratingsData)
      .execute();

    const result = await getActiveTestimonials();

    expect(result).toHaveLength(5);
    
    const ratings = result.map(t => t.rating).sort();
    expect(ratings).toEqual([1, 2, 3, 4, 5]);

    // Verify rating types
    result.forEach(testimonial => {
      expect(typeof testimonial.rating).toBe('number');
      expect(Number.isInteger(testimonial.rating)).toBe(true);
    });
  });
});