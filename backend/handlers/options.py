import json
from utils import json_response

def options_handler(event, context):
    """
    Handler for OPTIONS preflight requests.
    Returns 200 with CORS headers.
    """
    return json_response(200, {'message': 'CORS preflight successful'})
