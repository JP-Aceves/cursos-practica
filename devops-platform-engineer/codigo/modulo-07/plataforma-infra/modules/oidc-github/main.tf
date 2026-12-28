# Cada rol solo lo asume un job de un entorno de GitHub concreto: aud fijo y sub exacto.
data "aws_iam_policy_document" "confianza" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [var.proveedor_arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = var.subs
    }
  }
}

resource "aws_iam_role" "pipeline" {
  name                 = var.nombre
  assume_role_policy   = data.aws_iam_policy_document.confianza.json
  max_session_duration = 3600
}

resource "aws_iam_role_policy_attachment" "pipeline" {
  for_each   = toset(var.politicas)
  role       = aws_iam_role.pipeline.name
  policy_arn = each.value
}

# Permisos propios del rol, solo si hacen falta más que las políticas gestionadas.
resource "aws_iam_role_policy" "propia" {
  count  = var.politica_json == null ? 0 : 1
  name   = "${var.nombre}-propia"
  role   = aws_iam_role.pipeline.id
  policy = var.politica_json
}

# Backend S3 con use_lockfile: listar el bucket, leer el estado y crear y borrar el .tflock.
# Solo un rol que escribe puede sobrescribir el estado; el del plan lo lee y bloquea.
data "aws_iam_policy_document" "estado" {
  count = var.estado == null ? 0 : 1
  statement {
    actions   = ["s3:ListBucket"]
    resources = ["arn:aws:s3:::${var.estado.bucket}"]
  }
  statement {
    actions   = var.estado.escribe ? ["s3:GetObject", "s3:PutObject"] : ["s3:GetObject"]
    resources = ["arn:aws:s3:::${var.estado.bucket}/${var.estado.clave}"]
  }
  statement {
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["arn:aws:s3:::${var.estado.bucket}/${var.estado.clave}.tflock"]
  }
}

resource "aws_iam_role_policy" "estado" {
  count  = var.estado == null ? 0 : 1
  name   = "estado-terraform"
  role   = aws_iam_role.pipeline.id
  policy = data.aws_iam_policy_document.estado[0].json
}
