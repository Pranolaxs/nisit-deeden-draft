.PHONY: build run dev test clean migrate seed

# Build the application
build:
	go build -o bin/server cmd/server/main.go

# Run the application
run: build
	./bin/server

# Run in development mode with hot reload (requires air)
dev:
	air

# Run tests
test:
	go test -v ./...

# Clean build artifacts
clean:
	rm -rf bin/

# Download dependencies
deps:
	go mod download
	go mod tidy

# Format code
fmt:
	go fmt ./...

# Lint code (requires golangci-lint)
lint:
	golangci-lint run

# Generate swagger docs (requires swag)
swagger:
	swag init -g cmd/server/main.go -o docs

# Docker build
docker-build:
	docker build -t nisit-deeden-api .

# Docker run
docker-run:
	docker run -p 8080:8080 --env-file .env nisit-deeden-api
