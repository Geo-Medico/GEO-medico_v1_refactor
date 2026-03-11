FROM node:22-alpine

WORKDIR /app

COPY --chown=node:node user-service/package*.json ./
RUN npm install --omit=dev

COPY --chown=node:node shared/ /shared/
COPY --chown=node:node user-service/src/ ./src/

USER node
EXPOSE 3001

CMD ["npm", "start"]
