FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json angular.json tsconfig.json proxy.json ./
RUN npm install --no-audit --no-fund
COPY src src
RUN npm run build
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/pits/browser /usr/share/nginx/html
EXPOSE 4100
