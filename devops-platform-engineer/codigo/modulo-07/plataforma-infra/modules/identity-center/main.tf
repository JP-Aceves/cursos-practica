# IAM Identity Center se activa una vez a mano en la consola; aquí solo se leen sus datos.
data "aws_ssoadmin_instances" "this" {}

locals {
  instancia = tolist(data.aws_ssoadmin_instances.this.arns)[0]
}

resource "aws_ssoadmin_permission_set" "admin_lab" {
  name             = var.nombre
  description      = "Administración del laboratorio, con sesión corta."
  instance_arn     = local.instancia
  session_duration = var.duracion_sesion
}

resource "aws_ssoadmin_managed_policy_attachment" "admin_lab" {
  instance_arn       = local.instancia
  managed_policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
  permission_set_arn = aws_ssoadmin_permission_set.admin_lab.arn
}

resource "aws_ssoadmin_account_assignment" "persona" {
  instance_arn       = local.instancia
  permission_set_arn = aws_ssoadmin_permission_set.admin_lab.arn
  principal_id       = var.usuario_id
  principal_type     = "USER"
  target_id          = var.cuenta_id
  target_type        = "AWS_ACCOUNT"

  depends_on = [aws_ssoadmin_managed_policy_attachment.admin_lab]
}
