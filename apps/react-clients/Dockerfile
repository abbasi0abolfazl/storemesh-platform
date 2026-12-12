FROM node:22-alpine AS builder
ARG BUILD_TARGET=terminal
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN node scripts/build-target.mjs ${BUILD_TARGET}

FROM nginx:1.29-alpine
ARG BUILD_TARGET=terminal
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/${BUILD_TARGET} /usr/share/nginx/html
EXPOSE 80
