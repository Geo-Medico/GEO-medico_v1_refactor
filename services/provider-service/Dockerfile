FROM node:22-alpine

WORKDIR /app

COPY --chown=node:node package*.json ./
RUN npm install --omit=dev

COPY --chown=node:node . .

USER node
EXPOSE 3002

CMD ["npm", "start"]
