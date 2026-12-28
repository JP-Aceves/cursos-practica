# Va aparte: es lo primero que se crea en una cuenta y no depende de nada.
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.75" }
  }
}

provider "aws" {
  region = "eu-south-2"
}

variable "correo" {
  type        = string
  description = "Quién recibe los avisos. Mejor un grupo que una persona."
}

resource "aws_budgets_budget" "mes" {
  name         = "compas-mes"
  budget_type  = "COST"
  limit_amount = "50"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"
  dynamic "notification" {
    for_each = { ACTUAL = 50, FORECASTED = 100 }
    content {
      comparison_operator        = "GREATER_THAN"
      threshold                  = notification.value
      threshold_type             = "PERCENTAGE"
      notification_type          = notification.key
      subscriber_email_addresses = [var.correo]
    }
  }
}
