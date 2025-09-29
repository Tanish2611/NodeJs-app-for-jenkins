FROM node:16-alpine

WORKDIR /app
COPY package*.json ./
# Install prod dependencies only for image runtime (smaller final image)
RUN npm install --production
COPY . .
EXPOSE 8080

CMD ["node", "app.js"]
