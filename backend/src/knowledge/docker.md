# Docker Fundamentals

## What is Docker?

Docker is a containerization platform that packages an application and its dependencies into a container.

Containers provide consistent application environments across development, testing, and production.

## Docker Image

A Docker image is a read-only template used to create containers.

Images contain application code, runtime dependencies, libraries, and configuration needed to run an application.

Example:

docker build -t my-app:latest .

## Docker Container

A container is a running instance of a Docker image.

Useful commands:

docker ps
docker ps -a
docker logs CONTAINER_NAME
docker stop CONTAINER_NAME
docker start CONTAINER_NAME

## Dockerfile

A Dockerfile contains instructions for building a Docker image.

Common instructions:

- FROM: Defines the base image.
- WORKDIR: Sets the working directory.
- COPY: Copies files into the image.
- RUN: Executes commands during image construction.
- ENV: Defines environment variables.
- EXPOSE: Documents the application port.
- CMD: Defines the default container startup command.

## Docker Compose

Docker Compose manages multiple related containers using a YAML configuration file.

Example commands:

docker compose up -d
docker compose ps
docker compose logs
docker compose down

The -d option runs containers in the background.

## Docker Image Registry

A container registry stores and distributes Docker images.

Examples include Docker Hub and GitHub Container Registry (GHCR).

Example:

docker push ghcr.io/username/my-app:latest
docker pull ghcr.io/username/my-app:latest

## Common Docker Troubleshooting

### Container exits unexpectedly

Check container logs:

docker logs CONTAINER_NAME

Inspect its status:

docker ps -a

### Port already in use

Check whether another process or container is using the required host port.

### Image changes are not reflected

Rebuild the image and recreate the container using the updated image.

### Container cannot connect to another service

Check Docker network configuration, service names, exposed ports, and application connection settings.

## Docker Best Practices

- Use official and trusted base images.
- Prefer small production images.
- Avoid copying secrets into Docker images.
- Use .dockerignore to exclude unnecessary files.
- Run containers with non-root users when possible.
- Pin image versions for reproducible deployments.
- Use environment variables for runtime configuration.
