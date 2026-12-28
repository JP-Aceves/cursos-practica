output "endpoint" {
  description = "Dirección de la base de datos."
  value       = aws_db_instance.this.address
}

output "secreto_arn" {
  description = "ARN del secreto con la contraseña del administrador, gestionado por RDS."
  value       = aws_db_instance.this.master_user_secret[0].secret_arn
}

output "sg_id" {
  description = "Grupo de seguridad de la base de datos."
  value       = aws_security_group.this.id
}
