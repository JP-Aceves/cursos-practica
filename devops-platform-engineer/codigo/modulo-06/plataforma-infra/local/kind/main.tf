# Los dos entornos como instancias del mismo módulo: for_each en el bloque module.
module "entorno" {
  source   = "../../modules/entorno-k8s"
  for_each = toset(["dev", "prod"])
  prefijo  = var.prefijo
  entorno  = each.key
  max_pods = each.key == "prod" ? 40 : 20
}
