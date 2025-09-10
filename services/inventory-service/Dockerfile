FROM node:20-alpine
WORKDIR /app
COPY services/inventory-service/package.json ./
RUN npm install --omit=dev
COPY services/inventory-service/src ./src
COPY common ./common
EXPOSE 3000
CMD ["npm", "start"]
