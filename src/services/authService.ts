// Custom Authentication System for Hostinger MySQL
// Replaces Supabase Auth functionality

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mysql from 'mysql2/promise';

// Database connection configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'wintime_db',
  port: process.env.DB_PORT || 3306,
  charset: 'utf8mb4'
};

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

class AuthService {
  private pool: mysql.Pool;

  constructor() {
    this.pool = mysql.createPool(dbConfig);
  }

  // User registration
  async register(userData: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
  }) {
    const { email, password, firstName, lastName, phone, address } = userData;

    // Check if user already exists
    const [existingUsers] = await this.pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if ((existingUsers as any[]).length > 0) {
      throw new Error('User already exists with this email');
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert user
    const [result] = await this.pool.execute(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, address, email_confirmed_at) 
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [email, passwordHash, firstName, lastName, phone, address]
    );

    const userId = (result as any).insertId;

    // Create user profile
    await this.pool.execute(
      `INSERT INTO user_profiles (user_id, first_name, last_name, email, phone, address) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, firstName, lastName, email, phone, address]
    );

    return { id: userId, email, firstName, lastName };
  }

  // User login
  async login(email: string, password: string) {
    // Get user with password hash
    const [users] = await this.pool.execute(
      'SELECT id, email, password_hash, first_name, last_name, role, email_confirmed_at FROM users WHERE email = ?',
      [email]
    );

    const user = (users as any[])[0];
    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw new Error('Invalid email or password');
    }

    // Check if email is confirmed
    if (!user.email_confirmed_at) {
      throw new Error('Please confirm your email before logging in');
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      },
      token
    };
  }

  // Verify JWT token
  async verifyToken(token: string) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      
      // Get fresh user data
      const [users] = await this.pool.execute(
        'SELECT id, email, first_name, last_name, role FROM users WHERE id = ?',
        [decoded.userId]
      );

      const user = (users as any[])[0];
      if (!user) {
        throw new Error('User not found');
      }

      return {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      };
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  // Password reset request
  async requestPasswordReset(email: string) {
    const [users] = await this.pool.execute(
      'SELECT id, email FROM users WHERE email = ?',
      [email]
    );

    const user = (users as any[])[0];
    if (!user) {
      throw new Error('User not found');
    }

    // Generate reset token
    const resetToken = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Store reset token in database (you might want to create a password_resets table)
    // For now, we'll return the token to be sent via email
    
    return { resetToken, email: user.email };
  }

  // Reset password
  async resetPassword(token: string, newPassword: string) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      
      // Hash new password
      const saltRounds = 12;
      const passwordHash = await bcrypt.hash(newPassword, saltRounds);

      // Update password
      await this.pool.execute(
        'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
        [passwordHash, decoded.userId]
      );

      return { success: true };
    } catch (error) {
      throw new Error('Invalid or expired reset token');
    }
  }

  // Confirm email
  async confirmEmail(token: string) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      
      // Update email_confirmed_at
      await this.pool.execute(
        'UPDATE users SET email_confirmed_at = NOW() WHERE id = ?',
        [decoded.userId]
      );

      return { success: true };
    } catch (error) {
      throw new Error('Invalid or expired confirmation token');
    }
  }

  // Update user profile
  async updateProfile(userId: string, profileData: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
    city?: string;
    country?: string;
  }) {
    const { firstName, lastName, phone, address, city, country } = profileData;

    // Update users table
    await this.pool.execute(
      `UPDATE users SET 
       first_name = COALESCE(?, first_name),
       last_name = COALESCE(?, last_name),
       phone = COALESCE(?, phone),
       address = COALESCE(?, address),
       updated_at = NOW()
       WHERE id = ?`,
      [firstName, lastName, phone, address, userId]
    );

    // Update user_profiles table
    await this.pool.execute(
      `UPDATE user_profiles SET 
       first_name = COALESCE(?, first_name),
       last_name = COALESCE(?, last_name),
       phone = COALESCE(?, phone),
       address = COALESCE(?, address),
       city = COALESCE(?, city),
       country = COALESCE(?, country),
       updated_at = NOW()
       WHERE user_id = ?`,
      [firstName, lastName, phone, address, city, country, userId]
    );

    return { success: true };
  }

  // Get user by ID
  async getUserById(userId: string) {
    const [users] = await this.pool.execute(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.address, u.role,
              up.birth_date, up.birth_place, up.nationality, up.id_document_type,
              up.id_document_number, up.city, up.country, up.profile_photo
       FROM users u
       LEFT JOIN user_profiles up ON u.id = up.user_id
       WHERE u.id = ?`,
      [userId]
    );

    const user = (users as any[])[0];
    if (!user) {
      throw new Error('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone,
      address: user.address,
      role: user.role,
      birthDate: user.birth_date,
      birthPlace: user.birth_place,
      nationality: user.nationality,
      idDocumentType: user.id_document_type,
      idDocumentNumber: user.id_document_number,
      city: user.city,
      country: user.country,
      profilePhoto: user.profile_photo
    };
  }

  // Close database connection
  async close() {
    await this.pool.end();
  }
}

export default AuthService;


