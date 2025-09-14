import { db } from '../db';
import { whatsappTemplatesTable } from '../db/schema';
import { type WhatsAppTemplate, type Language } from '../schema';
import { eq, and } from 'drizzle-orm';

export const getWhatsAppTemplates = async (): Promise<WhatsAppTemplate[]> => {
  try {
    const results = await db.select()
      .from(whatsappTemplatesTable)
      .execute();

    return results.map(template => ({
      ...template,
      created_at: new Date(template.created_at),
      updated_at: new Date(template.updated_at)
    }));
  } catch (error) {
    console.error('Failed to fetch WhatsApp templates:', error);
    throw error;
  }
};

export const getActiveWhatsAppTemplates = async (): Promise<WhatsAppTemplate[]> => {
  try {
    const results = await db.select()
      .from(whatsappTemplatesTable)
      .where(eq(whatsappTemplatesTable.is_active, true))
      .execute();

    return results.map(template => ({
      ...template,
      created_at: new Date(template.created_at),
      updated_at: new Date(template.updated_at)
    }));
  } catch (error) {
    console.error('Failed to fetch active WhatsApp templates:', error);
    throw error;
  }
};

export const getWhatsAppTemplate = async (templateKey: string, language: Language): Promise<string> => {
  try {
    const results = await db.select()
      .from(whatsappTemplatesTable)
      .where(
        and(
          eq(whatsappTemplatesTable.template_key, templateKey),
          eq(whatsappTemplatesTable.is_active, true)
        )
      )
      .execute();

    if (results.length === 0) {
      throw new Error(`Template not found: ${templateKey}`);
    }

    const template = results[0];
    return language === 'ar' ? template.message_ar : template.message_en;
  } catch (error) {
    console.error('Failed to fetch WhatsApp template:', error);
    throw error;
  }
};

export const sendWhatsAppMessage = async (
  phoneNumber: string,
  templateKey: string,
  language: Language,
  variables: Record<string, string>
): Promise<boolean> => {
  try {
    // Get the template message
    const messageTemplate = await getWhatsAppTemplate(templateKey, language);
    
    // Replace variables in the template
    let message = messageTemplate;
    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      message = message.replace(new RegExp(placeholder, 'g'), value);
    });

    // In a real implementation, this would integrate with WhatsApp Business API
    // For now, we'll simulate the message sending
    console.log(`Sending WhatsApp message to ${phoneNumber}:`);
    console.log(`Template: ${templateKey} (${language})`);
    console.log(`Message: ${message}`);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Simulate successful sending
    return true;
  } catch (error) {
    console.error('Failed to send WhatsApp message:', error);
    throw error;
  }
};