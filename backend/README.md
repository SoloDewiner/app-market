# Database Initialization Script

This script creates an owner account and 10 test users in the database.

## Users Created

1. Owner account:
   - Email: owner@gmail.com (can be customized via OWNER_EMAIL environment variable)
   - Password: test1234
   - Role: owner

2. Test users (user1@gmail.com through user10@gmail.com):
   - Password: test1234
   - Role: user

## How to Run

Since this is a Dockerized application, you need to run the script within the Docker environment:

```bash
# Start the Docker containers first
# From the project root directory:
docker-compose up -d

# Run the initialization script in the backend container
docker exec -it app_backend npm run init-db
```

## What the Script Does

1. Connects to the MongoDB database
2. Creates an owner account if it doesn't already exist
3. Creates 10 test users (user1@gmail.com through user10@gmail.com) if they don't already exist
4. Displays a list of all users in the database

The script is safe to run multiple times - it won't create duplicate users.
