FROM node:20-alpine

ENV NODE_ENV=production
ENV PORT=10000
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --chown=node:node . .
RUN mkdir -p uploads && chown -R node:node uploads

USER node
EXPOSE 10000

CMD ["npm", "start"]
