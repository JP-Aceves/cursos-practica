terraform {
  required_providers { aws = { source = "hashicorp/aws" } }
}

variable "nombre" { type = string }
variable "tabla" { type = string }
variable "cubo" { type = string }
variable "cola" { type = string }
variable "repositorio" { type = string }

# La web solo mete pedidos en la cola. El trabajador los saca, reserva y deja el billete.
locals {
  permisos = {
    web = [{ Sid = "MeterPedidos", Effect = "Allow", Action = ["sqs:SendMessage"], Resource = var.cola }]
    trabajador = [
      { Sid = "SacarPedidos", Effect = "Allow", Resource = var.cola,
      Action = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"] },
      { Sid = "Reservar", Effect = "Allow", Action = ["dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query"], Resource = var.tabla },
      { Sid = "DejarBillete", Effect = "Allow", Action = ["s3:PutObject"], Resource = "${var.cubo}/billetes/*" },
    ]
  }
}

resource "aws_iam_role" "servicio" {
  for_each = local.permisos
  name     = "${var.nombre}-${each.key}"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "sts:AssumeRole", Principal = { Service = "ecs-tasks.amazonaws.com" } }]
  })
}

resource "aws_iam_role_policy" "servicio" {
  for_each = local.permisos
  name     = "minimos"
  role     = aws_iam_role.servicio[each.key].id
  policy   = jsonencode({ Version = "2012-10-17", Statement = each.value })
}

# El que despliega: sin claves, y solo desde el entorno de producción del repositorio.
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

resource "aws_iam_role" "despliegue" {
  name                 = "${var.nombre}-despliegue"
  max_session_duration = 3600
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow", Action = "sts:AssumeRoleWithWebIdentity"
      Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
      Condition = { StringEquals = {
        "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
        "token.actions.githubusercontent.com:sub" = "repo:${var.repositorio}:environment:produccion"
      } }
    }]
  })
}

output "roles" { value = { for k, r in aws_iam_role.servicio : k => r.arn } }
