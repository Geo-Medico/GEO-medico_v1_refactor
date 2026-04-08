FROM node:22-alpine AS build
WORKDIR /app

ARG VITE_API_URL=/api
ARG VITE_USER_API_URL=/api/users
ARG VITE_AUTH_API_URL=/api
ARG VITE_VOICE_SERVICE_URL=/api/voice-symptoms
ARG VITE_OLLAMA_URL=http://localhost:11434
ARG VITE_OLLAMA_MODEL=gemma:2b
ARG VITE_GOOGLE_CLIENT_ID=

ENV VITE_API_URL=${VITE_API_URL} \
	VITE_USER_API_URL=${VITE_USER_API_URL} \
	VITE_AUTH_API_URL=${VITE_AUTH_API_URL} \
	VITE_VOICE_SERVICE_URL=${VITE_VOICE_SERVICE_URL} \
	VITE_OLLAMA_URL=${VITE_OLLAMA_URL} \
	VITE_OLLAMA_MODEL=${VITE_OLLAMA_MODEL} \
	VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID}

COPY --chown=node:node package*.json ./
RUN npm install
COPY --chown=node:node . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
