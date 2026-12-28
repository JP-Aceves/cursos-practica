output "instancia_id" {
  description = "Identificador de la instancia, para Session Manager."
  value       = aws_instance.this.id
}

output "rol_nombre" {
  description = "Nombre del rol de la instancia, para añadirle permisos."
  value       = aws_iam_role.this.name
}
