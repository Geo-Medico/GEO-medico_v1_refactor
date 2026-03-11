FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node analytics-service/package*.json ./
RUN npm install --omit=dev
ENV NODE_PATH=/app/node_modules
COPY --chown=node:node shared/ /shared/
COPY --chown=node:node analytics-service/src/ ./src/
USER node
EXPOSE 3007
CMD ["npm", "start"]
