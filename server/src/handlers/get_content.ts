import { db } from '../db';
import { contentPagesTable } from '../db/schema';
import { type ContentPage, type Language } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getContentByPage = async (pageKey: string): Promise<ContentPage[]> => {
  try {
    const results = await db.select()
      .from(contentPagesTable)
      .where(eq(contentPagesTable.page_key, pageKey))
      .orderBy(asc(contentPagesTable.section_key), asc(contentPagesTable.field_key))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(content => ({
      ...content,
      // No numeric fields to convert in content pages
    }));
  } catch (error) {
    console.error('Failed to fetch content by page:', error);
    throw error;
  }
};

export const getPublishedContent = async (): Promise<ContentPage[]> => {
  try {
    const results = await db.select()
      .from(contentPagesTable)
      .where(eq(contentPagesTable.status, 'published'))
      .orderBy(asc(contentPagesTable.page_key), asc(contentPagesTable.section_key), asc(contentPagesTable.field_key))
      .execute();

    return results.map(content => ({
      ...content,
      // No numeric fields to convert in content pages
    }));
  } catch (error) {
    console.error('Failed to fetch published content:', error);
    throw error;
  }
};

export const getContentForAdmin = async (): Promise<ContentPage[]> => {
  try {
    const results = await db.select()
      .from(contentPagesTable)
      .orderBy(asc(contentPagesTable.page_key), asc(contentPagesTable.section_key), asc(contentPagesTable.field_key))
      .execute();

    return results.map(content => ({
      ...content,
      // No numeric fields to convert in content pages
    }));
  } catch (error) {
    console.error('Failed to fetch content for admin:', error);
    throw error;
  }
};

export const getLocalizedContent = async (pageKey: string, language: Language): Promise<Record<string, string>> => {
  try {
    const results = await db.select()
      .from(contentPagesTable)
      .where(eq(contentPagesTable.page_key, pageKey))
      .orderBy(asc(contentPagesTable.section_key), asc(contentPagesTable.field_key))
      .execute();

    // Build flattened object with section.field keys
    const localizedContent: Record<string, string> = {};
    
    results.forEach(content => {
      const key = `${content.section_key}.${content.field_key}`;
      
      // Get content based on language, fallback to other language if not available
      let contentValue: string | null = null;
      if (language === 'ar') {
        contentValue = content.content_ar || content.content_en;
      } else {
        contentValue = content.content_en || content.content_ar;
      }
      
      // Only include non-null values
      if (contentValue !== null) {
        localizedContent[key] = contentValue;
      }
    });

    return localizedContent;
  } catch (error) {
    console.error('Failed to fetch localized content:', error);
    throw error;
  }
};