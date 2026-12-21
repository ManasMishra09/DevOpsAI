
output "nginx_url" {
  description = "URL to access the Nginx container"
  value       = "http://localhost:8081"
}

output "nginx_container_id" {
  description = "ID of the Terraform-managed Nginx container"
  value       = docker_container.nginx.id
}

output "nginx_image" {
  description = "Docker image used by Nginx"
  value       = docker_image.nginx.name
}
