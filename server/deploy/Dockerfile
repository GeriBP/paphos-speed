FROM node:22-alpine
WORKDIR /game
COPY dist/ ./
USER node
ENV PORT=8080 WEB=/game/web
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s --start-interval=1s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "relay.cjs"]
