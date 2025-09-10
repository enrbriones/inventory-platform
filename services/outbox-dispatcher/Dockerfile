FROM node:20-alpine
WORKDIR /app
COPY services/outbox-dispatcher/package.json ./
RUN npm install --omit=dev
COPY services/outbox-dispatcher/src ./src
# Copia la carpeta common desde el contexto de build (raíz)
COPY common ./common
EXPOSE 3000
CMD ["npm", "start"]
