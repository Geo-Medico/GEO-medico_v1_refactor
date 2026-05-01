FROM node:22-alpine

WORKDIR /app

COPY --chown=node:node virtualcare-service/package*.json ./
RUN npm install --omit=dev

COPY --chown=node:node virtualcare-service/src/ ./src/

USER node
EXPOSE 3009

CMD ["node", "src/index.js"]
