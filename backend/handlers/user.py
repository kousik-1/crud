import json
import logging
import traceback
from db import get_db_connection
from utils import json_response

logger = logging.getLogger()
logger.setLevel(logging.INFO)

def home(event, context):
    """
    Protected Home Endpoint. 
    """
    try:
        # Retrieve user_id from Authorizer context
        # Note: Depending on API Gateway setup, keys might be strings
        user_id = event['requestContext']['authorizer']['user_id']
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute("SELECT id, name, email, mobile_number FROM users WHERE id = %s", (user_id,))
                user = cursor.fetchone()
                
                if user:
                    return json_response(200, {
                        'message': f"Welcome home, {user['name']}!",
                        'user_details': user
                    })
                else:
                    return json_response(404, {'message': 'User not found'})
        finally:
            conn.close()

    except Exception as e:
        logger.error(f"Error in home: {traceback.format_exc()}")
        return json_response(500, {'message': 'Internal Server Error'})

def edit_user(event, context):
    """
    Protected Edit/Update Endpoint.
    """
    try:
        user_id = event['requestContext']['authorizer']['user_id']
        
        if not event.get('body'):
            return json_response(400, {'message': 'No data provided'})
        
        body = json.loads(event['body'])
        name = body.get('name')
        mobile_number = body.get('mobile_number')
        
        # Build update query dynamically
        updates = []
        params = []
        if name:
            updates.append("name = %s")
            params.append(name)
        if mobile_number:
            updates.append("mobile_number = %s")
            params.append(mobile_number)
            
        if not updates:
            return json_response(400, {'message': 'No fields to update'})
            
        params.append(user_id) # For WHERE clause
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                query = f"UPDATE users SET {', '.join(updates)} WHERE id = %s"
                cursor.execute(query, tuple(params))
                
                if cursor.rowcount == 0:
                     # Could mean ID not found or no change
                    pass 
                
            conn.commit()
            return json_response(200, {'message': 'User updated successfully'})
        finally:
            conn.close()

    except Exception as e:
        logger.error(f"Error in edit_user: {traceback.format_exc()}")
        return json_response(500, {'message': 'Internal Server Error'})
