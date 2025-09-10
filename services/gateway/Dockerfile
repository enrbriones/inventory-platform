FROM node:20-alpine
WORKDIR /app
COPY services/gateway/package.json ./
RUN npm install --omit=dev
COPY services/gateway/src ./src
COPY common ./common
EXPOSE 3000
CMD ["npm", "start"]
