import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { contentPagesTable } from '../db/schema';
import { type CreateContentInput } from '../schema';
import { createContent } from '../handlers/create_content';
import { eq } from 'drizzle-orm';

// Test inputs for different content types
const textContentInput: CreateContentInput = {
  page_key: 'home',
  section_key: 'hero',
  field_key: 'title',
  content_ar: 'أهلاً وسهلاً بكم في خدماتنا المميزة',
  content_en: 'Welcome to our premium services',
  content_type: 'text',
  status: 'published'
};

const htmlContentInput: CreateContentInput = {
  page_key: 'services',
  section_key: 'features',
  field_key: 'description',
  content_ar: '<p>وصف مفصل للخدمات المقدمة</p>',
  content_en: '<p>Detailed description of provided services</p>',
  content_type: 'html',
  status: 'draft'
};

const imageContentInput: CreateContentInput = {
  page_key: 'gallery',
  section_key: 'hero',
  field_key: 'banner_image',
  content_ar: 'https://example.com/banner-ar.jpg',
  content_en: 'https://example.com/banner-en.jpg',
  content_type: 'image_url',
  status: 'published'
};

const jsonContentInput: CreateContentInput = {
  page_key: 'services',
  section_key: 'pricing',
  field_key: 'config',
  content_ar: '{"currency": "SAR", "display": "شامل الضريبة"}',
  content_en: '{"currency": "SAR", "display": "Tax included"}',
  content_type: 'json'
};

describe('createContent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create text content with published status', async () => {
    const result = await createContent(textContentInput);

    // Basic field validation
    expect(result.page_key).toEqual('home');
    expect(result.section_key).toEqual('hero');
    expect(result.field_key).toEqual('title');
    expect(result.content_ar).toEqual('أهلاً وسهلاً بكم في خدماتنا المميزة');
    expect(result.content_en).toEqual('Welcome to our premium services');
    expect(result.content_type).toEqual('text');
    expect(result.status).toEqual('published');
    expect(result.version).toEqual(1);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create HTML content with draft status', async () => {
    const result = await createContent(htmlContentInput);

    expect(result.page_key).toEqual('services');
    expect(result.section_key).toEqual('features');
    expect(result.field_key).toEqual('description');
    expect(result.content_ar).toEqual('<p>وصف مفصل للخدمات المقدمة</p>');
    expect(result.content_en).toEqual('<p>Detailed description of provided services</p>');
    expect(result.content_type).toEqual('html');
    expect(result.status).toEqual('draft');
    expect(result.version).toEqual(1);
  });

  it('should create image URL content', async () => {
    const result = await createContent(imageContentInput);

    expect(result.page_key).toEqual('gallery');
    expect(result.section_key).toEqual('hero');
    expect(result.field_key).toEqual('banner_image');
    expect(result.content_ar).toEqual('https://example.com/banner-ar.jpg');
    expect(result.content_en).toEqual('https://example.com/banner-en.jpg');
    expect(result.content_type).toEqual('image_url');
    expect(result.status).toEqual('published');
  });

  it('should create JSON content with default draft status', async () => {
    const result = await createContent(jsonContentInput);

    expect(result.page_key).toEqual('services');
    expect(result.section_key).toEqual('pricing');
    expect(result.field_key).toEqual('config');
    expect(result.content_ar).toEqual('{"currency": "SAR", "display": "شامل الضريبة"}');
    expect(result.content_en).toEqual('{"currency": "SAR", "display": "Tax included"}');
    expect(result.content_type).toEqual('json');
    expect(result.status).toEqual('draft'); // Default status applied
    expect(result.version).toEqual(1);
  });

  it('should save content to database', async () => {
    const result = await createContent(textContentInput);

    // Query using proper drizzle syntax
    const contents = await db.select()
      .from(contentPagesTable)
      .where(eq(contentPagesTable.id, result.id))
      .execute();

    expect(contents).toHaveLength(1);
    expect(contents[0].page_key).toEqual('home');
    expect(contents[0].section_key).toEqual('hero');
    expect(contents[0].field_key).toEqual('title');
    expect(contents[0].content_ar).toEqual('أهلاً وسهلاً بكم في خدماتنا المميزة');
    expect(contents[0].content_en).toEqual('Welcome to our premium services');
    expect(contents[0].content_type).toEqual('text');
    expect(contents[0].status).toEqual('published');
    expect(contents[0].version).toEqual(1);
    expect(contents[0].created_at).toBeInstanceOf(Date);
    expect(contents[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle nullable Arabic content', async () => {
    const inputWithNullArabic: CreateContentInput = {
      page_key: 'about',
      section_key: 'team',
      field_key: 'bio',
      content_ar: null,
      content_en: 'English only content',
      content_type: 'text',
      status: 'published'
    };

    const result = await createContent(inputWithNullArabic);

    expect(result.content_ar).toBeNull();
    expect(result.content_en).toEqual('English only content');
    expect(result.status).toEqual('published');
  });

  it('should handle nullable English content', async () => {
    const inputWithNullEnglish: CreateContentInput = {
      page_key: 'about',
      section_key: 'history',
      field_key: 'story',
      content_ar: 'محتوى باللغة العربية فقط',
      content_en: null,
      content_type: 'text',
      status: 'draft'
    };

    const result = await createContent(inputWithNullEnglish);

    expect(result.content_ar).toEqual('محتوى باللغة العربية فقط');
    expect(result.content_en).toBeNull();
    expect(result.status).toEqual('draft');
  });

  it('should handle content with undefined optional fields', async () => {
    const minimalInput: CreateContentInput = {
      page_key: 'contact',
      section_key: 'info',
      field_key: 'phone',
      content_type: 'text'
      // content_ar, content_en, and status are optional/undefined
    };

    const result = await createContent(minimalInput);

    expect(result.page_key).toEqual('contact');
    expect(result.section_key).toEqual('info');
    expect(result.field_key).toEqual('phone');
    expect(result.content_type).toEqual('text');
    expect(result.content_ar).toBeNull();
    expect(result.content_en).toBeNull();
    expect(result.status).toEqual('draft'); // Default applied
    expect(result.version).toEqual(1);
  });

  it('should create multiple content entries with different keys', async () => {
    const input1: CreateContentInput = {
      page_key: 'home',
      section_key: 'hero',
      field_key: 'subtitle',
      content_ar: 'العنوان الفرعي',
      content_en: 'Subtitle',
      content_type: 'text'
    };

    const input2: CreateContentInput = {
      page_key: 'home',
      section_key: 'services',
      field_key: 'title',
      content_ar: 'خدماتنا',
      content_en: 'Our Services',
      content_type: 'text'
    };

    const result1 = await createContent(input1);
    const result2 = await createContent(input2);

    // Verify both entries were created with different IDs
    expect(result1.id).not.toEqual(result2.id);
    expect(result1.field_key).toEqual('subtitle');
    expect(result2.field_key).toEqual('title');

    // Verify both exist in database
    const allContents = await db.select()
      .from(contentPagesTable)
      .execute();

    expect(allContents).toHaveLength(2);
  });
});