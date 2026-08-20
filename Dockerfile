FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# Same-origin relative path: nginx proxies /api/* to the backend container,
# so the built web bundle never needs to know the real domain/IP.
ARG API_BASE_URL=/api
ENV API_BASE_URL=$API_BASE_URL
RUN node -e "const fs=require('fs');const p='./app.json';const j=JSON.parse(fs.readFileSync(p));j.expo.extra=Object.assign({},j.expo.extra,{apiBaseUrl:process.env.API_BASE_URL});fs.writeFileSync(p,JSON.stringify(j,null,2));"

RUN npm run export:web

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
