output "dns_balanceador" {
  description = "Nombre DNS del balanceador, para Route 53."
  value       = aws_lb.this.dns_name
}

output "cluster" {
  description = "Nombre del clúster de ECS."
  value       = aws_ecs_cluster.this.name
}

output "servicio" {
  description = "Nombre del servicio de ECS."
  value       = aws_ecs_service.this.name
}

output "sg_tareas_id" {
  description = "Grupo de seguridad de las tareas, para abrir la base de datos solo a ellas."
  value       = aws_security_group.tareas.id
}

output "zona_balanceador" {
  description = "Zona alojada del balanceador, para el alias de Route 53."
  value       = aws_lb.this.zone_id
}

output "rol_ejecucion_arn" {
  description = "Rol de ejecución: baja la imagen, escribe logs y lee los secretos al arrancar."
  value       = aws_iam_role.ejecucion.arn
}

output "rol_tarea_arn" {
  description = "Rol de tarea: el del código de la aplicación."
  value       = aws_iam_role.tarea.arn
}

output "grupo_logs" {
  description = "Grupo de logs de CloudWatch de la tarea."
  value       = aws_cloudwatch_log_group.this.name
}
