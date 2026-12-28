# Estágio 1: Build do Frontend React/Vite com TypeScript
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# Garante permissão de execução nos binários do Node caso venham com permissão de leitura do Windows/SCP
RUN chmod -R +x node_modules/.bin || true
RUN npm run build

# Estágio 2: Servidor Nginx em Produção
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
