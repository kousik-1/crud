import json
import logging
import traceback
from db import get_db_connection
from utils import json_response, generate_token

logger = logging.getLogger()
logger.setLevel(logging.INFO)

import os

# Preset Admin Credentials
ADMIN_CREDENTIALS = {
    "email": os.environ.get("ADMIN_EMAIL"),
    "password": os.environ.get("ADMIN_PASSWORD")
}

def admin_signin(event, context):
    """
    Admin Login with preset credentials.
    """
    try:
        if not event.get('body'):
            return json_response(400, {'message': 'No data provided'})
        
        body = json.loads(event['body'])
        email = body.get('email')
        password = body.get('password')

        if email == ADMIN_CREDENTIALS['email'] and password == ADMIN_CREDENTIALS['password']:
            # Generate a token with role='admin'
            token = generate_token(0, email, role='admin')
            return json_response(200, {
                'message': 'Admin login successful',
                'token': token
            })
        else:
            return json_response(401, {'message': 'Invalid admin credentials'})

    except Exception as e:
        logger.error(f"Error in admin_signin: {traceback.format_exc()}")
        return json_response(500, {'message': 'Internal Server Error'})


def get_all_users(event, context):
    """
    Admin: Fetch all users.
    """
    try:
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute("SELECT id, name, email, mobile_number, account_status, created_at FROM users")
                users = cursor.fetchall()
                # Convert datetime objects to string if necessary, but fetchall usually returns python objects
                # default json serializer might fail on datetime.
                for user in users:
                    if user.get('created_at'):
                        user['created_at'] = str(user['created_at'])
                
                return json_response(200, users)
        finally:
            conn.close()

    except Exception as e:
        logger.error(f"Error in get_all_users: {traceback.format_exc()}")
        return json_response(500, {'message': 'Internal Server Error'})

def delete_user(event, context):
    """
    Admin: Delete a user by ID.
    Path Parameter: id
    """
    try:
        user_id = event['pathParameters']['id']
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Soft delete: Set account_status to 'Inactive'
                cursor.execute("UPDATE users SET account_status = 'Inactive' WHERE id = %s", (user_id,))
                conn.commit()
                
                if cursor.rowcount > 0:
                     return json_response(200, {'message': 'User deactivated successfully'})
                else:
                     return json_response(404, {'message': 'User not found'})
        finally:
            conn.close()

    except Exception as e:
        logger.error(f"Error in delete_user: {traceback.format_exc()}")
        return json_response(500, {'message': 'Internal Server Error'})

def admin_edit_user(event, context):
    """
    Admin: Edit any user's details.
    Path Parameter: id
    """
    try:
        if not event.get('body'):
            return json_response(400, {'message': 'No data provided'})
            
        target_user_id = event['pathParameters']['id']
        body = json.loads(event['body'])
        
        name = body.get('name')
        email = body.get('email')
        mobile_number = body.get('mobile_number')
        account_status = body.get('account_status')
        
        updates = []
        params = []
        
        if name:
            updates.append("name = %s")
            params.append(name)
        if email:
            updates.append("email = %s")
            params.append(email)
        if mobile_number:
            updates.append("mobile_number = %s")
            params.append(mobile_number)
        if account_status:
            updates.append("account_status = %s")
            params.append(account_status)
            
        if not updates:
            return json_response(400, {'message': 'No fields to update'})
            
        params.append(target_user_id)
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                query = f"UPDATE users SET {', '.join(updates)} WHERE id = %s"
                cursor.execute(query, tuple(params))
                conn.commit()
                
                if cursor.rowcount > 0:
                    return json_response(200, {'message': 'User updated successfully'})
                else:
                    return json_response(404, {'message': 'User not found or no changes made'})
        finally:
            conn.close()

    except Exception as e:
        logger.error(f"Error in admin_edit_user: {traceback.format_exc()}")
        return json_response(500, {'message': 'Internal Server Error'})
