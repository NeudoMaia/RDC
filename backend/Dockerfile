FROM node:20-slim

RUN apt-get update -y && apt-get install -y openssl
WORKDIR /usr/src/app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm install

COPY . .

RUN chmod -R +x node_modules/.bin || true
RUN npx prisma generate
RUN npm run build

EXPOSE 3001

CMD ["npm", "run", "start"]
