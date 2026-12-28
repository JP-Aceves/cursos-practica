module "presupuesto" {
  source     = "../../modules/presupuestos"
  nombre     = "cuenta-mensual"
  limite_usd = var.limite_mensual_usd
  correos    = var.correos_presupuesto
}

# Una vez por cuenta: los roles de cada entorno leen este proveedor, no lo crean.
module "oidc" {
  source = "../../modules/oidc-proveedor"
}

# Sin etiqueta activada como «de asignación de costes», no sale en Cost Explorer.
resource "aws_ce_cost_allocation_tag" "etiquetas" {
  for_each = toset(["Project", "Environment", "Owner"])
  tag_key  = each.value
  status   = "Active"
}

module "acceso_persona" {
  count      = var.usuario_identity_center == "" ? 0 : 1
  source     = "../../modules/identity-center"
  usuario_id = var.usuario_identity_center
  cuenta_id  = var.cuenta_id
}
