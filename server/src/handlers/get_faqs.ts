import { db } from '../db';
import { faqTable } from '../db/schema';
import { type FAQ } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getFAQs = async (): Promise<FAQ[]> => {
  try {
    // Fetch all FAQs for admin management, ordered by display_order and category
    const results = await db.select()
      .from(faqTable)
      .orderBy(asc(faqTable.category), asc(faqTable.display_order))
      .execute();

    // Convert database results to proper FAQ schema format
    return results.map(result => ({
      ...result,
      // Ensure all numeric fields are properly typed
      id: result.id,
      display_order: result.display_order,
      // Date fields are already properly converted by Drizzle
      created_at: result.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch FAQs:', error);
    throw error;
  }
};

export const getActiveFAQs = async (): Promise<FAQ[]> => {
  try {
    // Fetch only active FAQs for public display, organized by category and display order
    const results = await db.select()
      .from(faqTable)
      .where(eq(faqTable.is_active, true))
      .orderBy(asc(faqTable.category), asc(faqTable.display_order))
      .execute();

    // Convert database results to proper FAQ schema format
    return results.map(result => ({
      ...result,
      id: result.id,
      display_order: result.display_order,
      created_at: result.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch active FAQs:', error);
    throw error;
  }
};

export const getFAQsByCategory = async (category: string): Promise<FAQ[]> => {
  try {
    // Fetch FAQs filtered by category for organized help sections
    const results = await db.select()
      .from(faqTable)
      .where(eq(faqTable.category, category))
      .orderBy(asc(faqTable.display_order))
      .execute();

    // Convert database results to proper FAQ schema format
    return results.map(result => ({
      ...result,
      id: result.id,
      display_order: result.display_order,
      created_at: result.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch FAQs by category:', error);
    throw error;
  }
};