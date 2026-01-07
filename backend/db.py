import pymysql
import os
import logging
import sys

# Configure logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

def get_db_connection():
    """
    Establishes a connection to the AWS RDS MySQL database.
    """
    try:
        connection = pymysql.connect(
            host=os.environ.get('DB_HOST'),
            user=os.environ.get('DB_USER'),
            password=os.environ.get('DB_PASSWORD'), # Fallback for local testing or if env var not set in template
            database=os.environ.get('DB_NAME'),
            port=int(os.environ.get('DB_PORT', 3306)),
            cursorclass=pymysql.cursors.DictCursor,
            connect_timeout=5
        )
        return connection
    except pymysql.MySQLError as e:
        logger.error(f"ERROR: Unexpected error: Could not connect to MySQL instance. {e}")
        sys.exit()

def init_db():
    """
    Initializes the database functionality (e.g. creating tables).
    Should be run on cold start or via a separate migration script.
    """
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            # Create Users table
            create_table_query = """
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                mobile_number VARCHAR(20),
                account_status VARCHAR(20) DEFAULT 'Active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
            cursor.execute(create_table_query)
            
            # Migration: Check if account_status column exists (for existing tables)
            cursor.execute("SHOW COLUMNS FROM users LIKE 'account_status'")
            if not cursor.fetchone():
                logger.info("Migrating: Adding account_status column to users table.")
                cursor.execute("ALTER TABLE users ADD COLUMN account_status VARCHAR(20) DEFAULT 'Active'")

        conn.commit()
        logger.info("Database initialized successfully.")
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")
    finally:
        conn.close()
