# Use official Node.js runtime as base image
FROM node:20-alpine

# Set working directory
WORKDIR /usr/src/app

# Copy package.json and package-lock.json (if available)
COPY package*.json ./

# Install dependencies (this layer will be cached if package files don't change)
RUN npm install --only=production && npm cache clean --force

# Copy the rest of the application code
COPY . .

# Expose port 3000
EXPOSE 3000

# Start the application
# Expose port and start the app
EXPOSE 3000
CMD ["npm", "start"]
