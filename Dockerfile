# ==========================================
# ETAPA 1: Compilación (Builder)
# ==========================================
FROM node:20 AS builder
WORKDIR /app

COPY package.json tsconfig.json ./
RUN npm install

COPY src ./src
RUN npm run build

# ==========================================
# ETAPA 2: Ejecución (Runtime liviano)
# ==========================================
FROM node:20-alpine AS runtime
WORKDIR /app

# Variables de entorno por defecto (Actividad 2)
ENV NODE_ENV=production \
    PORT=3000 \
    APP_NAME=APE-Multicapa

COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force

# Copiamos solo el resultado compilado desde builder
COPY --from=builder /app/dist ./dist

EXPOSE 3000

# ENTRYPOINT fija el ejecutable; CMD aporta el argumento sobrescribible
ENTRYPOINT ["node"]
CMD ["dist/index.js"]