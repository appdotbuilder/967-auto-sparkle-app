import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { galleryImagesTable } from '../db/schema';
import { getGalleryImages, getFeaturedGalleryImages, getGalleryImagesByCategory } from '../handlers/get_gallery';

// Test gallery image data
const testGalleryImage1 = {
  title_ar: 'تنظيف داخلي فاخر',
  title_en: 'Premium Interior Cleaning',
  image_url: 'https://example.com/interior1.jpg',
  before_image_url: 'https://example.com/before1.jpg',
  after_image_url: 'https://example.com/after1.jpg',
  category: 'interior',
  is_featured: true,
  display_order: 1
};

const testGalleryImage2 = {
  title_ar: 'تنظيف خارجي ممتاز',
  title_en: 'Excellent Exterior Cleaning',
  image_url: 'https://example.com/exterior1.jpg',
  before_image_url: 'https://example.com/before2.jpg',
  after_image_url: 'https://example.com/after2.jpg',
  category: 'exterior',
  is_featured: false,
  display_order: 2
};

const testGalleryImage3 = {
  title_ar: 'تنظيف تفصيلي متقدم',
  title_en: 'Advanced Detail Cleaning',
  image_url: 'https://example.com/detail1.jpg',
  before_image_url: null,
  after_image_url: null,
  category: 'detail',
  is_featured: true,
  display_order: 3
};

const testGalleryImage4 = {
  title_ar: 'تنظيف داخلي عادي',
  title_en: 'Standard Interior Cleaning',
  image_url: 'https://example.com/interior2.jpg',
  before_image_url: 'https://example.com/before3.jpg',
  after_image_url: 'https://example.com/after3.jpg',
  category: 'interior',
  is_featured: false,
  display_order: 4
};

describe('Gallery Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('getGalleryImages', () => {
    it('should return empty array when no gallery images exist', async () => {
      const result = await getGalleryImages();

      expect(result).toEqual([]);
    });

    it('should fetch all gallery images ordered by display_order', async () => {
      // Insert test gallery images
      await db.insert(galleryImagesTable).values([
        testGalleryImage3, // display_order: 3
        testGalleryImage1, // display_order: 1
        testGalleryImage4, // display_order: 4
        testGalleryImage2  // display_order: 2
      ]).execute();

      const result = await getGalleryImages();

      expect(result).toHaveLength(4);

      // Verify ordering by display_order
      expect(result[0].display_order).toBe(1);
      expect(result[1].display_order).toBe(2);
      expect(result[2].display_order).toBe(3);
      expect(result[3].display_order).toBe(4);

      // Verify first image data
      expect(result[0].title_ar).toBe('تنظيف داخلي فاخر');
      expect(result[0].title_en).toBe('Premium Interior Cleaning');
      expect(result[0].image_url).toBe('https://example.com/interior1.jpg');
      expect(result[0].category).toBe('interior');
      expect(result[0].is_featured).toBe(true);
      expect(result[0].id).toBeDefined();
      expect(result[0].created_at).toBeInstanceOf(Date);
    });

    it('should include all fields including nullable ones', async () => {
      await db.insert(galleryImagesTable).values([
        testGalleryImage3 // Has null before/after images
      ]).execute();

      const result = await getGalleryImages();

      expect(result).toHaveLength(1);
      expect(result[0].before_image_url).toBeNull();
      expect(result[0].after_image_url).toBeNull();
      expect(result[0].title_ar).toBe('تنظيف تفصيلي متقدم');
      expect(result[0].title_en).toBe('Advanced Detail Cleaning');
    });
  });

  describe('getFeaturedGalleryImages', () => {
    it('should return empty array when no featured gallery images exist', async () => {
      // Insert non-featured images
      await db.insert(galleryImagesTable).values([
        testGalleryImage2, // is_featured: false
        testGalleryImage4  // is_featured: false
      ]).execute();

      const result = await getFeaturedGalleryImages();

      expect(result).toEqual([]);
    });

    it('should fetch only featured gallery images ordered by display_order', async () => {
      // Insert mix of featured and non-featured images
      await db.insert(galleryImagesTable).values([
        testGalleryImage3, // featured, display_order: 3
        testGalleryImage1, // featured, display_order: 1
        testGalleryImage2, // not featured, display_order: 2
        testGalleryImage4  // not featured, display_order: 4
      ]).execute();

      const result = await getFeaturedGalleryImages();

      expect(result).toHaveLength(2);

      // Verify only featured images returned
      expect(result.every(image => image.is_featured)).toBe(true);

      // Verify ordering by display_order (1, 3)
      expect(result[0].display_order).toBe(1);
      expect(result[1].display_order).toBe(3);

      // Verify content
      expect(result[0].title_en).toBe('Premium Interior Cleaning');
      expect(result[1].title_en).toBe('Advanced Detail Cleaning');
    });

    it('should handle single featured image', async () => {
      await db.insert(galleryImagesTable).values([
        testGalleryImage1 // featured
      ]).execute();

      const result = await getFeaturedGalleryImages();

      expect(result).toHaveLength(1);
      expect(result[0].is_featured).toBe(true);
      expect(result[0].title_ar).toBe('تنظيف داخلي فاخر');
    });
  });

  describe('getGalleryImagesByCategory', () => {
    it('should return empty array when no images exist in category', async () => {
      // Insert images with different categories
      await db.insert(galleryImagesTable).values([
        testGalleryImage1, // interior
        testGalleryImage2  // exterior
      ]).execute();

      const result = await getGalleryImagesByCategory('detail');

      expect(result).toEqual([]);
    });

    it('should fetch images filtered by category ordered by display_order', async () => {
      // Insert images with mixed categories
      await db.insert(galleryImagesTable).values([
        testGalleryImage4, // interior, display_order: 4
        testGalleryImage1, // interior, display_order: 1
        testGalleryImage2, // exterior, display_order: 2
        testGalleryImage3  // detail, display_order: 3
      ]).execute();

      const result = await getGalleryImagesByCategory('interior');

      expect(result).toHaveLength(2);

      // Verify all results have correct category
      expect(result.every(image => image.category === 'interior')).toBe(true);

      // Verify ordering by display_order (1, 4)
      expect(result[0].display_order).toBe(1);
      expect(result[1].display_order).toBe(4);

      // Verify content
      expect(result[0].title_en).toBe('Premium Interior Cleaning');
      expect(result[1].title_en).toBe('Standard Interior Cleaning');
    });

    it('should handle category filtering with featured and non-featured images', async () => {
      await db.insert(galleryImagesTable).values([
        testGalleryImage1, // interior, featured
        testGalleryImage4  // interior, not featured
      ]).execute();

      const result = await getGalleryImagesByCategory('interior');

      expect(result).toHaveLength(2);
      expect(result[0].is_featured).toBe(true);
      expect(result[1].is_featured).toBe(false);
    });

    it('should handle exterior category correctly', async () => {
      await db.insert(galleryImagesTable).values([
        testGalleryImage1, // interior
        testGalleryImage2, // exterior
        testGalleryImage3  // detail
      ]).execute();

      const result = await getGalleryImagesByCategory('exterior');

      expect(result).toHaveLength(1);
      expect(result[0].category).toBe('exterior');
      expect(result[0].title_en).toBe('Excellent Exterior Cleaning');
    });

    it('should handle detail category correctly', async () => {
      await db.insert(galleryImagesTable).values([
        testGalleryImage3 // detail
      ]).execute();

      const result = await getGalleryImagesByCategory('detail');

      expect(result).toHaveLength(1);
      expect(result[0].category).toBe('detail');
      expect(result[0].before_image_url).toBeNull();
      expect(result[0].after_image_url).toBeNull();
    });
  });
});