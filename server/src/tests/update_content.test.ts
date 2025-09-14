import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { contentPagesTable } from '../db/schema';
import { type UpdateContentInput, type CreateContentInput } from '../schema';
import { updateContent, publishContent } from '../handlers/update_content';
import { eq } from 'drizzle-orm';

// Test data
const testContentData = {
  page_key: 'home',
  section_key: 'hero',
  field_key: 'title',
  content_ar: 'العنوان الرئيسي',
  content_en: 'Main Title',
  content_type: 'text',
  status: 'draft' as const
};

describe('updateContent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update content with all fields', async () => {
    // Create initial content
    const [created] = await db.insert(contentPagesTable)
      .values(testContentData)
      .returning()
      .execute();

    // Update input
    const updateInput: UpdateContentInput = {
      id: created.id,
      content_ar: 'العنوان المحدث',
      content_en: 'Updated Title',
      status: 'published'
    };

    const result = await updateContent(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(created.id);
    expect(result.content_ar).toEqual('العنوان المحدث');
    expect(result.content_en).toEqual('Updated Title');
    expect(result.status).toEqual('published');
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());

    // Verify unchanged fields
    expect(result.page_key).toEqual(testContentData.page_key);
    expect(result.section_key).toEqual(testContentData.section_key);
    expect(result.field_key).toEqual(testContentData.field_key);
    expect(result.content_type).toEqual(testContentData.content_type);
    expect(result.version).toEqual(1); // Version should remain unchanged in update
  });

  it('should update only provided fields', async () => {
    // Create initial content
    const [created] = await db.insert(contentPagesTable)
      .values(testContentData)
      .returning()
      .execute();

    // Update only Arabic content
    const updateInput: UpdateContentInput = {
      id: created.id,
      content_ar: 'العنوان الجديد فقط'
    };

    const result = await updateContent(updateInput);

    // Verify only Arabic content was updated
    expect(result.content_ar).toEqual('العنوان الجديد فقط');
    expect(result.content_en).toEqual(testContentData.content_en); // Should remain unchanged
    expect(result.status).toEqual(testContentData.status); // Should remain unchanged
  });

  it('should update content to null values', async () => {
    // Create initial content
    const [created] = await db.insert(contentPagesTable)
      .values(testContentData)
      .returning()
      .execute();

    // Update with null values
    const updateInput: UpdateContentInput = {
      id: created.id,
      content_ar: null,
      content_en: null
    };

    const result = await updateContent(updateInput);

    // Verify null updates
    expect(result.content_ar).toBeNull();
    expect(result.content_en).toBeNull();
  });

  it('should save updated content to database', async () => {
    // Create initial content
    const [created] = await db.insert(contentPagesTable)
      .values(testContentData)
      .returning()
      .execute();

    // Update content
    const updateInput: UpdateContentInput = {
      id: created.id,
      content_ar: 'محتوى محفوظ',
      status: 'published'
    };

    await updateContent(updateInput);

    // Verify database was updated
    const [dbContent] = await db.select()
      .from(contentPagesTable)
      .where(eq(contentPagesTable.id, created.id))
      .execute();

    expect(dbContent.content_ar).toEqual('محتوى محفوظ');
    expect(dbContent.status).toEqual('published');
    expect(dbContent.updated_at).toBeInstanceOf(Date);
    expect(dbContent.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());
  });

  it('should throw error for non-existent content', async () => {
    const updateInput: UpdateContentInput = {
      id: 999,
      content_ar: 'محتوى غير موجود'
    };

    await expect(updateContent(updateInput)).rejects.toThrow(/Content page with id 999 not found/i);
  });
});

describe('publishContent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should publish draft content', async () => {
    // Create draft content
    const [created] = await db.insert(contentPagesTable)
      .values({
        ...testContentData,
        status: 'draft',
        version: 1
      })
      .returning()
      .execute();

    const result = await publishContent(created.id);

    // Verify content was published
    expect(result.id).toEqual(created.id);
    expect(result.status).toEqual('published');
    expect(result.version).toEqual(2); // Version should be incremented
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());

    // Verify other fields remain unchanged
    expect(result.page_key).toEqual(testContentData.page_key);
    expect(result.content_ar).toEqual(testContentData.content_ar);
    expect(result.content_en).toEqual(testContentData.content_en);
    expect(result.content_type).toEqual(testContentData.content_type);
  });

  it('should publish already published content', async () => {
    // Create already published content
    const [created] = await db.insert(contentPagesTable)
      .values({
        ...testContentData,
        status: 'published',
        version: 3
      })
      .returning()
      .execute();

    const result = await publishContent(created.id);

    // Verify status remains published and version incremented
    expect(result.status).toEqual('published');
    expect(result.version).toEqual(4); // Version should still be incremented
  });

  it('should save published content to database', async () => {
    // Create draft content
    const [created] = await db.insert(contentPagesTable)
      .values({
        ...testContentData,
        status: 'draft',
        version: 1
      })
      .returning()
      .execute();

    await publishContent(created.id);

    // Verify database was updated
    const [dbContent] = await db.select()
      .from(contentPagesTable)
      .where(eq(contentPagesTable.id, created.id))
      .execute();

    expect(dbContent.status).toEqual('published');
    expect(dbContent.version).toEqual(2);
    expect(dbContent.updated_at).toBeInstanceOf(Date);
    expect(dbContent.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());
  });

  it('should increment version correctly for multiple publishes', async () => {
    // Create draft content
    const [created] = await db.insert(contentPagesTable)
      .values({
        ...testContentData,
        status: 'draft',
        version: 1
      })
      .returning()
      .execute();

    // First publish
    const firstPublish = await publishContent(created.id);
    expect(firstPublish.version).toEqual(2);

    // Second publish (simulate republishing)
    const secondPublish = await publishContent(created.id);
    expect(secondPublish.version).toEqual(3);

    // Third publish
    const thirdPublish = await publishContent(created.id);
    expect(thirdPublish.version).toEqual(4);
  });

  it('should throw error for non-existent content', async () => {
    await expect(publishContent(999)).rejects.toThrow(/Content page with id 999 not found/i);
  });
});

describe('updateContent and publishContent integration', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should handle update then publish workflow', async () => {
    // Create initial content
    const [created] = await db.insert(contentPagesTable)
      .values({
        ...testContentData,
        status: 'draft',
        version: 1
      })
      .returning()
      .execute();

    // Update content
    const updateInput: UpdateContentInput = {
      id: created.id,
      content_ar: 'محتوى محدث للنشر',
      content_en: 'Updated content for publishing'
    };

    const updated = await updateContent(updateInput);
    expect(updated.status).toEqual('draft');
    expect(updated.version).toEqual(1); // Version unchanged on update
    expect(updated.content_ar).toEqual('محتوى محدث للنشر');

    // Then publish
    const published = await publishContent(created.id);
    expect(published.status).toEqual('published');
    expect(published.version).toEqual(2); // Version incremented on publish
    expect(published.content_ar).toEqual('محتوى محدث للنشر'); // Content preserved
    expect(published.content_en).toEqual('Updated content for publishing');
  });

  it('should handle draft to published status change via update', async () => {
    // Create draft content
    const [created] = await db.insert(contentPagesTable)
      .values({
        ...testContentData,
        status: 'draft',
        version: 1
      })
      .returning()
      .execute();

    // Update status directly to published (different from publishContent)
    const updateInput: UpdateContentInput = {
      id: created.id,
      status: 'published'
    };

    const result = await updateContent(updateInput);
    expect(result.status).toEqual('published');
    expect(result.version).toEqual(1); // Version NOT incremented via update
  });
});