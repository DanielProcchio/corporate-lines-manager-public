FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG VITE_API_URL=/api
ARG VITE_APP_NAME="Corporate Lines Manager"
ARG VITE_COMPANY_NAME="Mi Empresa"
ARG VITE_EMAIL_DOMAIN=empresa.com
ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_APP_NAME=${VITE_APP_NAME}
ENV VITE_COMPANY_NAME=${VITE_COMPANY_NAME}
ENV VITE_EMAIL_DOMAIN=${VITE_EMAIL_DOMAIN}

RUN npm run build

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
