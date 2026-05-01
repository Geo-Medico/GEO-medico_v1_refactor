FROM node:22-alpine
RUN apk add --no-cache tesseract-ocr tesseract-ocr-data-eng python3 py3-pip \
 && pip3 install --no-cache-dir --break-system-packages pydicom pillow
WORKDIR /app
COPY --chown=node:node medical-records-service/package*.json ./
RUN npm install --omit=dev
ENV NODE_PATH=/app/node_modules
COPY --chown=node:node shared/ /shared/
COPY --chown=node:node medical-records-service/src/ ./src/
USER node
EXPOSE 3004
CMD ["npm", "start"]
