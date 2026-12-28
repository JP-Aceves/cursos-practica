output "url" {
  description = "Dirección del repositorio, sin etiqueta ni digest."
  value       = aws_ecr_repository.this.repository_url
}

output "arn" {
  description = "ARN del repositorio, para las políticas de IAM."
  value       = aws_ecr_repository.this.arn
}
