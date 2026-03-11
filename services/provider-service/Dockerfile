FROM node:22-alpine

WORKDIR /app

COPY --chown=node:node provider-service/package*.json ./
RUN npm install --omit=dev

COPY --chown=node:node shared/ /shared/
COPY --chown=node:node provider-service/src/ ./src/

USER node
EXPOSE 3002

CMD ["npm", "start"]
