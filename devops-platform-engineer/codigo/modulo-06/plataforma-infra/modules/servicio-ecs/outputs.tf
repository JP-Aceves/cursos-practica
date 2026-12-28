output "dns_balanceador" {
  description = "Nombre DNS del balanceador, para Route 53."
  value       = aws_lb.this.dns_name
}

output "cluster" {
  description = "Nombre del clúster de ECS."
  value       = aws_ecs_cluster.this.name
}
