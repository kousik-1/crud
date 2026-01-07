# Backend REST API - Python & AWS SAM

This project is a Serverless Backend API built with Python, AWS Lambda, API Gateway, and AWS RDS (MySQL).

## Prerequisites

- AWS CLI installed and configured
- AWS SAM CLI installed
- Docker (optional, for local testing)

## Project Structure

- `template.yaml`: AWS SAM infrastructure definition.
- `src/`: Application source code.
  - `handlers/`: Lambda function handlers (Auth, User).
  - `db.py`: Database connection logic.
  - `utils.py`: Security and helper functions.

## Database setup

The `template.yaml` includes an `AWS::RDS::DBInstance` resource. 
**Important**: 
1. The password in `template.yaml` is a placeholder. Change it or use AWS Secrets Manager for production.
2. The Security Group allows `0.0.0.0/0`. In a real VPC, restrict this to the Lambda Security Group.

## Deployment

1. **Build the application:**
   ```bash
   sam build
   ```

2. **Deploy to AWS:**
   ```bash
   sam deploy --guided
   ```
   Follow the prompts. SAM will create the CloudFormation stack.

## API Endpoints

- **POST /signup**: `{ "name": "...", "email": "...", "password": "...", "mobile_number": "..." }`
- **POST /signin**: `{ "email": "...", "password": "..." }` -> Returns `token`
- **GET /home**: Headers: `Authorization: <token>`
- **PUT /edit**: Headers: `Authorization: <token>`, Body: `{ "name": "...", "mobile_number": "..." }`

## Local Development (Optional)

To run locally (without RDS connectivity unless you provide remote creds):
```bash
sam local start-api
```
