import { db } from '../db';
import { adminUsersTable } from '../db/schema';
import { type AdminLoginInput, type AdminUser } from '../schema';
import { eq } from 'drizzle-orm';

// Simple password hashing using Node.js crypto (in production, use bcrypt)
const hashPassword = async (password: string): Promise<string> => {
  const crypto = await import('crypto');
  return crypto.createHash('sha256').update(password).digest('hex');
};

const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  const hashedInput = await hashPassword(password);
  return hashedInput === hash;
};

export const loginAdmin = async (input: AdminLoginInput): Promise<AdminUser | null> => {
  try {
    // Find admin by email
    const adminResults = await db.select()
      .from(adminUsersTable)
      .where(eq(adminUsersTable.email, input.email))
      .execute();

    if (adminResults.length === 0) {
      return null; // Admin not found
    }

    const admin = adminResults[0];

    // Verify password
    const isValidPassword = await verifyPassword(input.password, admin.password_hash);
    if (!isValidPassword) {
      return null; // Invalid password
    }

    // Update last login timestamp
    const updatedResults = await db.update(adminUsersTable)
      .set({ 
        last_login: new Date(),
        updated_at: new Date()
      })
      .where(eq(adminUsersTable.id, admin.id))
      .returning()
      .execute();

    return updatedResults[0];
  } catch (error) {
    console.error('Admin login failed:', error);
    throw error;
  }
};

export const getAdminByEmail = async (email: string): Promise<AdminUser | null> => {
  try {
    const results = await db.select()
      .from(adminUsersTable)
      .where(eq(adminUsersTable.email, email))
      .execute();

    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Get admin by email failed:', error);
    throw error;
  }
};

export const createAdminUser = async (email: string, password: string, name: string): Promise<AdminUser> => {
  try {
    // Check if email already exists
    const existingAdmin = await getAdminByEmail(email);
    if (existingAdmin) {
      throw new Error('Admin with this email already exists');
    }

    // Validate password strength (basic validation)
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create admin user
    const results = await db.insert(adminUsersTable)
      .values({
        email,
        password_hash: passwordHash,
        name,
        last_login: null
      })
      .returning()
      .execute();

    return results[0];
  } catch (error) {
    console.error('Admin user creation failed:', error);
    throw error;
  }
};