// Hybrid Database + Storage Service
// Uses MySQL for database operations and Supabase for file storage
// Best of both worlds: cost savings + file storage benefits

import mysql from 'mysql2/promise';
import { supabase } from './supabaseClient'; // Keep Supabase for storage only

// Database configuration for Hostinger MySQL
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'wintime_db',
  port: parseInt(process.env.DB_PORT || '3306'),
  charset: 'utf8mb4',
  acquireTimeout: 60000,
  timeout: 60000,
  reconnect: true
};

class HybridDatabaseService {
  private pool: mysql.Pool;

  constructor() {
    this.pool = mysql.createPool(dbConfig);
  }

  // Database operations (MySQL)
  async query(sql: string, params: any[] = []): Promise<any> {
    try {
      const [rows] = await this.pool.execute(sql, params);
      return rows;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  }

  // Select operations
  async select(table: string, options: {
    columns?: string[];
    where?: Record<string, any>;
    orderBy?: string;
    limit?: number;
    offset?: number;
  } = {}) {
    const { columns = ['*'], where = {}, orderBy, limit, offset } = options;
    
    let sql = `SELECT ${columns.join(', ')} FROM ${table}`;
    const params: any[] = [];

    // Add WHERE clause
    if (Object.keys(where).length > 0) {
      const whereClause = Object.keys(where)
        .map(key => `${key} = ?`)
        .join(' AND ');
      sql += ` WHERE ${whereClause}`;
      params.push(...Object.values(where));
    }

    // Add ORDER BY
    if (orderBy) {
      sql += ` ORDER BY ${orderBy}`;
    }

    // Add LIMIT and OFFSET
    if (limit) {
      sql += ` LIMIT ${limit}`;
      if (offset) {
        sql += ` OFFSET ${offset}`;
      }
    }

    return await this.query(sql, params);
  }

  // Insert operations
  async insert(table: string, data: Record<string, any>) {
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => '?').join(', ');

    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
    const result = await this.query(sql, values);
    
    return {
      data: { ...data, id: (result as any).insertId },
      error: null
    };
  }

  // Update operations
  async update(table: string, data: Record<string, any>, where: Record<string, any>) {
    const setClause = Object.keys(data)
      .map(key => `${key} = ?`)
      .join(', ');
    
    const whereClause = Object.keys(where)
      .map(key => `${key} = ?`)
      .join(' AND ');

    const sql = `UPDATE ${table} SET ${setClause} WHERE ${whereClause}`;
    const params = [...Object.values(data), ...Object.values(where)];
    
    const result = await this.query(sql, params);
    
    return {
      data: null,
      error: null,
      count: (result as any).affectedRows
    };
  }

  // Delete operations
  async delete(table: string, where: Record<string, any>) {
    const whereClause = Object.keys(where)
      .map(key => `${key} = ?`)
      .join(' AND ');

    const sql = `DELETE FROM ${table} WHERE ${whereClause}`;
    const params = Object.values(where);
    
    const result = await this.query(sql, params);
    
    return {
      data: null,
      error: null,
      count: (result as any).affectedRows
    };
  }

  // File storage operations (Supabase Storage)
  async uploadFile(bucket: string, path: string, file: File, metadata?: Record<string, any>) {
    try {
      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(path, file, { 
          cacheControl: '3600',
          upsert: true 
        });

      if (error) {
        throw error;
      }

      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(path);

      // Store file metadata in MySQL database
      await this.insert('file_storage', {
        bucket,
        file_path: path,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        metadata: JSON.stringify(metadata || {}),
        public_url: publicUrlData.publicUrl
      });

      return {
        data: {
          path: data.path,
          fullPath: data.path,
          name: file.name,
          id: data.path,
          updated_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          last_accessed_at: new Date().toISOString(),
          metadata: metadata || {},
          buckets: {
            id: bucket,
            name: bucket,
            owner: 'system',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            public: true
          },
          publicUrl: publicUrlData.publicUrl
        },
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: error
      };
    }
  }

  // Download file from Supabase Storage
  async downloadFile(bucket: string, path: string) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .download(path);

      if (error) {
        throw error;
      }

      return {
        data: data,
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: error
      };
    }
  }

  // Delete file from Supabase Storage
  async deleteFile(bucket: string, path: string) {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([path]);

      if (error) {
        throw error;
      }

      // Remove from MySQL metadata
      await this.delete('file_storage', { bucket, file_path: path });

      return {
        data: null,
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: error
      };
    }
  }

  // Get file URL from Supabase Storage
  getFileUrl(bucket: string, path: string) {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);
    return data.publicUrl;
  }

  // List files in bucket
  async listFiles(bucket: string, path?: string) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(path);

      if (error) {
        throw error;
      }

      return {
        data: data,
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: error
      };
    }
  }

  // Transaction support for database operations
  async transaction(callback: (client: HybridDatabaseService) => Promise<any>) {
    const connection = await this.pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Create a new service instance with the transaction connection
      const transactionService = new HybridDatabaseService();
      transactionService.pool = connection as any;
      
      const result = await callback(transactionService);
      
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Close database connection
  async close() {
    await this.pool.end();
  }
}

// Create singleton instance
const hybridDbService = new HybridDatabaseService();

export default hybridDbService;
export { HybridDatabaseService };


