FROM node:20-alpine
WORKDIR /app
COPY services/analytics-projection/package.json ./
RUN npm install --omit=dev
COPY services/analytics-projection/src ./src
# Copia la carpeta common desde el contexto de build (raíz)
COPY common ./common
EXPOSE 3003
CMD ["npm", "start"]
