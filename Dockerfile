FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN mkdir -p .proofgate && chown node:node .proofgate
USER node
ENV HOST=0.0.0.0
EXPOSE 4173
CMD ["npm","start"]
