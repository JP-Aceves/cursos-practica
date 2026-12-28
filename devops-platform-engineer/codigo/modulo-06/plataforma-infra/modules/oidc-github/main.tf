# El proveedor OIDC es único por cuenta y URL: un solo módulo crea el proveedor y todos los roles del pipeline.
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

# Cada rol solo lo asume un job de un entorno de GitHub concreto: aud fijo y sub exacto.
data "aws_iam_policy_document" "confianza" {
  for_each = var.roles
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = each.value.subs
    }
  }
}

resource "aws_iam_role" "pipeline" {
  for_each             = var.roles
  name                 = "${var.nombre}-${each.key}"
  assume_role_policy   = data.aws_iam_policy_document.confianza[each.key].json
  max_session_duration = 3600
}

# El backend S3 con use_lockfile: listar el bucket, leer el estado y crear y borrar el .tflock.
# Solo un rol que escribe puede sobrescribir el estado.
data "aws_iam_policy_document" "estado" {
  for_each = var.roles
  statement {
    actions   = ["s3:ListBucket"]
    resources = ["arn:aws:s3:::${var.estado.bucket}"]
  }
  statement {
    actions   = each.value.escribe ? ["s3:GetObject", "s3:PutObject"] : ["s3:GetObject"]
    resources = ["arn:aws:s3:::${var.estado.bucket}/${var.estado.clave}"]
  }
  statement {
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["arn:aws:s3:::${var.estado.bucket}/${var.estado.clave}.tflock"]
  }
}

resource "aws_iam_role_policy" "estado" {
  for_each = var.roles
  name     = "estado-terraform"
  role     = aws_iam_role.pipeline[each.key].id
  policy   = data.aws_iam_policy_document.estado[each.key].json
}

locals {
  adjuntos = merge([
    for rol, r in var.roles : { for p in r.politicas : "${rol} ${p}" => { rol = rol, politica = p } }
  ]...)
}

resource "aws_iam_role_policy_attachment" "pipeline" {
  for_each   = local.adjuntos
  role       = aws_iam_role.pipeline[each.value.rol].name
  policy_arn = each.value.politica
}
