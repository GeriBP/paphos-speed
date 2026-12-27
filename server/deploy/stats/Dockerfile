FROM node:22-alpine
WORKDIR /stats
COPY dist/stats/ ./
RUN mkdir /data /geo && chown node:node /data
USER node
ENV PORT=8080 DATA=/data GEO=/geo STATIC=/stats/admin NODE_NO_WARNINGS=1
HEALTHCHECK --interval=30s --timeout=4s --start-period=10s --start-interval=1s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "stats.mjs"]
