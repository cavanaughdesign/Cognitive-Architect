FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV PUPPETEER_SKIP_DOWNLOAD=true
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY tsconfig.json index.ts startup-initialization.ts ./
COPY agents agents
COPY knowledge knowledge
COPY prompts prompts
COPY src src
COPY test test
COPY tools tools
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production CA_REQUIRE_MCP_V2=true CA_WORKFLOW_DB=/state/reviews.sqlite
RUN mkdir -p /state /app/data && chown node:node /state /app/data
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json README.md ./
COPY skills skills
COPY --chown=node:node data/elicitation_templates data/elicitation_templates
USER node
ENTRYPOINT ["node", "dist/index.js"]
