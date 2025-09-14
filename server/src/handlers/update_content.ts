import { db } from '../db';
import { contentPagesTable } from '../db/schema';
import { type UpdateContentInput, type ContentPage } from '../schema';
import { eq } from 'drizzle-orm';

export const updateContent = async (input: UpdateContentInput): Promise<ContentPage> => {
  try {
    // Build update object with only provided fields
    const updateData: Record<string, any> = {
      updated_at: new Date()
    };

    if (input.content_ar !== undefined) {
      updateData['content_ar'] = input.content_ar;
    }

    if (input.content_en !== undefined) {
      updateData['content_en'] = input.content_en;
    }

    if (input.status !== undefined) {
      updateData['status'] = input.status;
    }

    // Update the content page
    const result = await db.update(contentPagesTable)
      .set(updateData)
      .where(eq(contentPagesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Content page with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Content update failed:', error);
    throw error;
  }
};

export const publishContent = async (id: number): Promise<ContentPage> => {
  try {
    // First, get the current content to increment version
    const [current] = await db.select()
      .from(contentPagesTable)
      .where(eq(contentPagesTable.id, id))
      .execute();

    if (!current) {
      throw new Error(`Content page with id ${id} not found`);
    }

    // Update content to published status and increment version
    const result = await db.update(contentPagesTable)
      .set({
        status: 'published',
        version: current.version + 1,
        updated_at: new Date()
      })
      .where(eq(contentPagesTable.id, id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Content publish failed:', error);
    throw error;
  }
};