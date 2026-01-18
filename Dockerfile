# 1. Use an official Node.js runtime as a parent image
FROM node:20-alpine

# 2. Set the working directory inside the container
WORKDIR /app

# 3. Copy package files first (for better caching)
COPY package*.json ./

# 4. Install dependencies (including devDependencies like tsx)
RUN npm install

# 5. Copy the rest of your application code
COPY . .

# 6. Expose the port your app runs on
EXPOSE 5500

# 7. Define the command to run your app
# We use npx tsx to run the TypeScript file directly
CMD ["npx", "tsx", "index.ts"]
