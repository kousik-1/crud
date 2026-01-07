# Nexus Frontend

This is a premium, glassmorphism-styled frontend for the CRUD backend.

## Structure
- `index.html`: The main entry point containing the Auth and Dashboard views.
- `style.css`: Contains all the styling, animations, and responsive design rules.
- `app.js`: Handles all the logic, state management, and API integration.

## Features
- **Authentication**: Sign Up and Sign In using the backend API.
- **Dashboard**: View your profile details (Name, Email, ID).
- **Edit Profile**: Update your Name and Mobile Number.
- **Smart UI**: Toast notifications for success/error messages, loading states, and smooth transitions.

## How to Run
You can open `index.html` directly in your browser. 

For the best experience (to avoid any local file security restrictions), run a simple local server:

1. Open a terminal in this directory.
2. Run: 
   ```bash
   python -m http.server 8000
   ```
3. Open `http://localhost:8000` in your browser.

## Configuration
The backend API URL is configured in `app.js`:
```javascript
const API_BASE_URL = 'https://r1anlvlzbf.execute-api.ap-south-1.amazonaws.com/Prod';
```
