FROM node:22-alpine

WORKDIR /app

COPY --chown=node:node ambulance-service/package*.json ./
RUN npm install --omit=dev

COPY --chown=node:node ambulance-service/src/ ./src/

USER node
EXPOSE 4000

CMD ["node", "src/index.js"]
