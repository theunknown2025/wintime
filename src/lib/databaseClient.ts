// MySQL Database Client for Hostinger
// Replaces Supabase client functionality

import mysql from 'mysql2/promise';

// Database configuration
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

class DatabaseClient {
  private pool: mysql.Pool;

  constructor() {
    this.pool = mysql.createPool(dbConfig);
  }

  // Generic query method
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

  // File storage operations (replacing Supabase Storage)
  async uploadFile(bucket: string, path: string, file: Buffer, metadata?: Record<string, any>) {
    // For Hostinger, you'll typically store files in the public_html directory
    // This is a simplified version - you might want to use a proper file storage service
    
    const fs = require('fs');
    const path_module = require('path');
    
    try {
      // Create directory if it doesn't exist
      const uploadDir = `public/uploads/${bucket}`;
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      // Write file
      const filePath = path_module.join(uploadDir, path);
      fs.writeFileSync(filePath, file);

      // Return public URL
      const publicUrl = `${process.env.APP_URL || 'http://localhost'}/uploads/${bucket}/${path}`;
      
      return {
        data: {
          path: filePath,
          fullPath: filePath,
          name: path_module.basename(path),
          id: path_module.basename(path),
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
          publicUrl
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

  // Download file
  async downloadFile(bucket: string, path: string) {
    const fs = require('fs');
    const path_module = require('path');
    
    try {
      const filePath = path_module.join(`public/uploads/${bucket}`, path);
      const fileBuffer = fs.readFileSync(filePath);
      
      return {
        data: fileBuffer,
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: error
      };
    }
  }

  // Delete file
  async deleteFile(bucket: string, path: string) {
    const fs = require('fs');
    const path_module = require('path');
    
    try {
      const filePath = path_module.join(`public/uploads/${bucket}`, path);
      fs.unlinkSync(filePath);
      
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

  // Get file URL
  getFileUrl(bucket: string, path: string) {
    return `${process.env.APP_URL || 'http://localhost'}/uploads/${bucket}/${path}`;
  }

  // Transaction support
  async transaction(callback: (client: DatabaseClient) => Promise<any>) {
    const connection = await this.pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Create a new client instance with the transaction connection
      const transactionClient = new DatabaseClient();
      transactionClient.pool = connection as any;
      
      const result = await callback(transactionClient);
      
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Close connection
  async close() {
    await this.pool.end();
  }
}

// Create singleton instance
const dbClient = new DatabaseClient();

export default dbClient;
export { DatabaseClient };


