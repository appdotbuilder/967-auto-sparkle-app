import { db } from '../db';
import { galleryImagesTable } from '../db/schema';
import { type GalleryImage } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getGalleryImages = async (): Promise<GalleryImage[]> => {
  try {
    const results = await db.select()
      .from(galleryImagesTable)
      .orderBy(asc(galleryImagesTable.display_order))
      .execute();

    return results.map(image => ({
      ...image,
      created_at: image.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch gallery images:', error);
    throw error;
  }
};

export const getFeaturedGalleryImages = async (): Promise<GalleryImage[]> => {
  try {
    const results = await db.select()
      .from(galleryImagesTable)
      .where(eq(galleryImagesTable.is_featured, true))
      .orderBy(asc(galleryImagesTable.display_order))
      .execute();

    return results.map(image => ({
      ...image,
      created_at: image.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch featured gallery images:', error);
    throw error;
  }
};

export const getGalleryImagesByCategory = async (category: string): Promise<GalleryImage[]> => {
  try {
    const results = await db.select()
      .from(galleryImagesTable)
      .where(eq(galleryImagesTable.category, category))
      .orderBy(asc(galleryImagesTable.display_order))
      .execute();

    return results.map(image => ({
      ...image,
      created_at: image.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch gallery images by category:', error);
    throw error;
  }
};