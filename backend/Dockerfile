# Stage 1: Build binary
FROM golang:1.24-alpine AS builder

WORKDIR /app

# Enable automatic toolchain handling
ENV GOTOOLCHAIN=auto

COPY . .

RUN go mod tidy
RUN CGO_ENABLED=0 GOOS=linux go build -o /school-backend ./cmd/server/main.go

# Stage 2: Final lightweight image
FROM alpine:latest
RUN apk --no-cache add ca-certificates

WORKDIR /root/
COPY --from=builder /school-backend .
COPY --from=builder /app/.env .env

EXPOSE 8080
CMD ["./school-backend"]