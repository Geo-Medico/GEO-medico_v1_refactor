FROM node:22-alpine

WORKDIR /app

COPY --chown=node:node careplan-service/package*.json ./
RUN npm install --omit=dev

COPY --chown=node:node careplan-service/src/ ./src/

USER node
EXPOSE 3008

CMD ["node", "src/index.js"]
