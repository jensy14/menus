FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY apps/web/package.json apps/web/package.json
COPY apps/web/tsconfig.json apps/web/tsconfig.json
COPY apps/web/next.config.ts apps/web/next.config.ts
COPY apps/web/next-env.d.ts apps/web/next-env.d.ts
COPY apps/web/app apps/web/app
COPY packages/shared/package.json packages/shared/package.json
COPY packages/shared/tsconfig.json packages/shared/tsconfig.json
COPY packages/shared/src packages/shared/src

RUN npm install

COPY . .
RUN mkdir -p apps/web/public && cp -R public/. apps/web/public/

WORKDIR /app/apps/web

EXPOSE 3000

CMD ["npm", "run", "dev"]
