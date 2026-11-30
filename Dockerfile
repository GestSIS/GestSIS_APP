FROM node:26

WORKDIR /app
# Utilisateur non-root node (UID 1000) ; le volume anonyme /app/node_modules reprend ce propriétaire
RUN mkdir -p /app/node_modules && chown node:node /app/node_modules

RUN npm install --global pnpm@12

USER node
RUN git config --global --add safe.directory /app

CMD [ "sh" ]
