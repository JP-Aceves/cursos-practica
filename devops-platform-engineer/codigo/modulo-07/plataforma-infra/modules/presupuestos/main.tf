# Un presupuesto avisa, no corta nada: los datos se actualizan hasta tres veces al día.
resource "aws_budgets_budget" "mensual" {
  name         = var.nombre
  budget_type  = "COST"
  limit_amount = tostring(var.limite_usd)
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  # Aviso al gastar la mitad y al llegar al 80 % del límite: gasto ya hecho.
  dynamic "notification" {
    for_each = var.avisos_reales
    content {
      comparison_operator        = "GREATER_THAN"
      threshold                  = notification.value
      threshold_type             = "PERCENTAGE"
      notification_type          = "ACTUAL"
      subscriber_email_addresses = var.correos
    }
  }

  # Aviso previo: AWS prevé que se superará el límite antes de que acabe el mes.
  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = var.correos
  }
}
