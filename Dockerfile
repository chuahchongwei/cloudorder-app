# Container image for CloudOrder (for Docker-based deployments such as Cloud Run or Azure Container Apps)
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
