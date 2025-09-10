FROM node:20-alpine
WORKDIR /app
COPY services/api-orders/package.json ./
RUN npm install --omit=dev
COPY services/api-orders/src ./src
COPY common ./common
EXPOSE 3000
CMD ["npm", "start"]
