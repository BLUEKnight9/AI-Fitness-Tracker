# 🏋️ AI-Powered Fitness Tracker

A full-stack fitness tracking application built with a **microservices architecture**. Users can log workouts and receive AI-generated coaching recommendations powered by **Groq's LLaMA 3.1** model — delivered asynchronously via a **RabbitMQ** event pipeline.

---

## 🏗️ Architecture

```
React Frontend (Vite)
        │
        ▼
Spring Cloud API Gateway (port 8085)  ◄──  Keycloak OAuth 2.0 / JWT
        │
        ├──► User Service       (port 8081)  →  PostgreSQL
        ├──► Activity Service   (port 8082)  →  MongoDB
        │         │
        │         └──► RabbitMQ (fitness.exchange)
        │                         │
        └──► AI Service        (port 8083)  →  MongoDB
                  ▲                │
                  └── Consumes ────┘
                      activity.queue → Groq LLaMA 3.1 API

Spring Cloud Config Server  (port 8888)
Netflix Eureka Server       (port 8761)
```

---

## 🧩 Services

| Service | Description | Tech |
|---|---|---|
| **gateway** | Single entry point, JWT validation, route to services | Spring Cloud Gateway, OAuth2 Resource Server |
| **user-service** | User registration & profile management | Spring Boot, PostgreSQL, JPA |
| **activity-service** | Log and retrieve workout activities | Spring Boot, MongoDB, RabbitMQ Producer |
| **ai-service** | Async AI recommendation generation | Spring Boot, RabbitMQ Consumer, Groq API |
| **config-server** | Centralized config for all services | Spring Cloud Config |
| **eureka-server** | Service discovery & registration | Netflix Eureka |

---

## ⚙️ Tech Stack

**Backend**
- Java 21, Spring Boot 3
- Spring Cloud Gateway, Config Server, Netflix Eureka
- Spring Security OAuth2 (Keycloak)
- RabbitMQ (event-driven messaging)
- MongoDB, PostgreSQL
- Groq API — LLaMA 3.1 8B Instant

**Frontend**
- React 19, Vite
- Keycloak-JS (SSO)
- React Router v7, Axios
- Recharts (activity dashboards)

---

## 🔑 Key Features

- **Event-driven AI pipeline** — logging an activity publishes a RabbitMQ message; the AI service consumes it asynchronously and calls Groq's LLM to generate personalized recommendations (improvements, next workouts, safety tips)
- **Per-user daily AI rate limiting** — configurable cap on LLM calls per user per day with graceful fallback responses
- **Centralized security** — all routes protected by Keycloak JWT tokens validated at the gateway; user identity propagated to downstream services via request headers
- **Distributed configuration** — all service configs managed centrally via Spring Cloud Config Server
- **Service discovery** — all services register with Eureka; gateway uses `lb://` load-balanced URIs

---

## 🚀 Running Locally

### Prerequisites
- Java 21+
- Node.js 18+
- Docker (for RabbitMQ, MongoDB, PostgreSQL, Keycloak)

### 1. Start infrastructure

```bash
# RabbitMQ
docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management

# MongoDB
docker run -d --name mongodb -p 27017:27017 mongo

# PostgreSQL
docker run -d --name postgres -p 5432:5432 -e POSTGRES_PASSWORD=yourpassword postgres

# Keycloak
docker run -d --name keycloak -p 8181:8080 -e KEYCLOAK_ADMIN=admin -e KEYCLOAK_ADMIN_PASSWORD=admin quay.io/keycloak/keycloak:latest start-dev
```

### 2. Configure Keycloak
1. Open `http://localhost:8181`
2. Create a realm: `fitness-realm`
3. Create a client for the frontend with the appropriate redirect URIs

### 3. Set environment variables

```bash
export DB_PASSWORD=your_postgres_password
export GROQ_API_KEY=your_groq_api_key
```

> Get a free Groq API key at [console.groq.com](https://console.groq.com)

### 4. Start backend services (in order)

```bash
# 1. Config Server
cd microservice-fitness-backend/config-server && ./mvnw spring-boot:run

# 2. Eureka Server
cd microservice-fitness-backend/eureka-server && ./mvnw spring-boot:run

# 3. Remaining services (any order)
cd microservice-fitness-backend/user-service && ./mvnw spring-boot:run
cd microservice-fitness-backend/activity-service && ./mvnw spring-boot:run
cd microservice-fitness-backend/ai-service && ./mvnw spring-boot:run
cd microservice-fitness-backend/gateway && ./mvnw spring-boot:run
```

### 5. Start frontend

```bash
cd fitness-frontend/fitness-ai-app
npm install
npm run dev
```

Open `http://localhost:5173`

---

## 📁 Project Structure

```
fitness-project-microservices/
├── microservice-fitness-backend/
│   ├── config-server/
│   ├── eureka-server/
│   ├── gateway/
│   ├── user-service/
│   ├── activity-service/
│   └── ai-service/
└── fitness-frontend/
    └── fitness-ai-app/
```
