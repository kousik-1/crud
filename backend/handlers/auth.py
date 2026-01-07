import json
import logging
import traceback
from db import get_db_connection, init_db
from utils import json_response, hash_password, check_password, generate_token, decode_token

logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Attempt to initialize DB (create tables) roughly once (e.g. cold start)
# In a real heavy-traffic app, use a migration tool.
init_db()

def signup(event, context):
    try:
        if not event.get('body'):
            return json_response(400, {'message': 'No data provided'})
        
        body = json.loads(event['body'])
        name = body.get('name')
        email = body.get('email')
        password = body.get('password')
        mobile_number = body.get('mobile_number')

        if not all([name, email, password]):
            return json_response(400, {'message': 'Name, email, and password are required'})

        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if user exists
                cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
                if cursor.fetchone():
                    return json_response(409, {'message': 'User already exists'})

                hashed_pw = hash_password(password)
                insert_query = """
                INSERT INTO users (name, email, password_hash, mobile_number, account_status)
                VALUES (%s, %s, %s, %s, %s)
                """
                cursor.execute(insert_query, (name, email, hashed_pw, mobile_number, 'Active'))
                user_id = cursor.lastrowid
            conn.commit()
            
            # Auto-login or just return success
            return json_response(201, {'message': 'User created successfully', 'user_id': user_id})
            
        finally:
            conn.close()

    except Exception as e:
        logger.error(f"Error in signup: {traceback.format_exc()}")
        return json_response(500, {'message': 'Internal Server Error'})

def signin(event, context):
    try:
        if not event.get('body'):
            return json_response(400, {'message': 'No data provided'})
        
        body = json.loads(event['body'])
        email = body.get('email')
        password = body.get('password')

        if not email or not password:
            return json_response(400, {'message': 'Email and password required'})

        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute("SELECT id, name, email, password_hash, account_status FROM users WHERE email = %s", (email,))
                user = cursor.fetchone()
                
                if user and check_password(password, user['password_hash']):
                    # Check Account Status
                    if user.get('account_status') != 'Active':
                         return json_response(403, {'message': 'Account is not active. Please contact admin.'})

                    token = generate_token(user['id'], user['email'])
                    return json_response(200, {
                        'message': 'Login successful',
                        'token': token,
                        'user': {'id': user['id'], 'name': user['name'], 'email': user['email'], 'account_status': user.get('account_status')}
                    })
                else:
                    return json_response(401, {'message': 'Invalid credentials'})
        finally:
            conn.close()

    except Exception as e:
        logger.error(f"Error in signin: {traceback.format_exc()}")
        return json_response(500, {'message': 'Internal Server Error'})

def authorizer(event, context):
    """
    Lambda Authorizer for API Gateway.
    """
    token = event.get('authorizationToken')
    
    # Remove 'Bearer ' prefix if present
    if token and token.startswith('Bearer '):
        token = token.split(' ')[1]

    if not token:
        raise Exception('Unauthorized')  # 401

    decoded = decode_token(token)
    if decoded:
        # Use wildcard resource to avoid caching issues preventing access to other endpoints
        method_arn = event['methodArn']
        parts = method_arn.split('/')
        if len(parts) >= 2:
            # parts[0] is arn...api, parts[1] is stage. Append /* to allow all methods/resources
            wildcard_resource = f"{parts[0]}/{parts[1]}/*"
        else:
            wildcard_resource = method_arn

        return generate_policy(decoded['user_id'], 'Allow', wildcard_resource)
    else:
        raise Exception('Unauthorized') # or return Deny policy

def generate_policy(principal_id, effect, resource):
    """
    Helper to generate IAM policy for Authorizer.
    """
    auth_response = {}
    auth_response['principalId'] = principal_id
    if effect and resource:
        policy_document = {}
        policy_document['Version'] = '2012-10-17'
        statement = []
        statement_one = {}
        statement_one['Action'] = 'execute-api:Invoke'
        statement_one['Effect'] = effect
        statement_one['Resource'] = resource
        statement.append(statement_one)
        policy_document['Statement'] = statement
        auth_response['policyDocument'] = policy_document
    
    # Optional: Pass context to backend Lambda
    auth_response['context'] = {
        'user_id': principal_id
    }
    return auth_response
