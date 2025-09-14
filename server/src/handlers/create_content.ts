import { db } from '../db';
import { contentPagesTable } from '../db/schema';
import { type CreateContentInput, type ContentPage } from '../schema';

export const createContent = async (input: CreateContentInput): Promise<ContentPage> => {
  try {
    // Insert content record
    const result = await db.insert(contentPagesTable)
      .values({
        page_key: input.page_key,
        section_key: input.section_key,
        field_key: input.field_key,
        content_ar: input.content_ar ?? null,
        content_en: input.content_en ?? null,
        content_type: input.content_type,
        status: input.status ?? 'draft',
        version: 1
      })
      .returning()
      .execute();

    // Return the created content record
    const contentPage = result[0];
    return contentPage;
  } catch (error) {
    console.error('Content creation failed:', error);
    throw error;
  }
};