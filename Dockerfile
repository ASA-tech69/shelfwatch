FROM node:22-alpine
WORKDIR /app
# install packages first, so Docker can reuse this layer
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
# folder for the log file; run as a normal user, not root
RUN mkdir /logs && chown node /logs
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "src/server.js"]
