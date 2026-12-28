output "arn" {
  description = "ARN del secreto, para valueFrom y para la política del rol de ejecución."
  value       = aws_secretsmanager_secret.this.arn
}
