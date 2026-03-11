FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node appointment-service/package*.json ./
RUN npm install --omit=dev
ENV NODE_PATH=/app/node_modules
COPY --chown=node:node shared/ /shared/
COPY --chown=node:node appointment-service/src/ ./src/
USER node
EXPOSE 3003
CMD ["npm", "start"]
