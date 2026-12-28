# Terraform crea el contenedor del secreto, nunca su valor: el valor entra fuera, con
# aws secretsmanager put-secret-value, y no se queda en el estado.
resource "aws_secretsmanager_secret" "this" {
  name                    = var.nombre
  description             = var.descripcion
  recovery_window_in_days = var.dias_de_recuperacion
}
