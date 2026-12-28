locals {
  nombre = "${var.prefijo}-${var.entorno}"
  etiquetas = {
    "app.kubernetes.io/part-of"    = var.prefijo
    "app.kubernetes.io/managed-by" = "terraform"
    entorno                        = var.entorno
  }
}

resource "kubernetes_namespace_v1" "this" {
  metadata {
    name   = local.nombre
    labels = local.etiquetas
  }
}

resource "kubernetes_resource_quota_v1" "this" {
  metadata {
    name      = "tope"
    namespace = kubernetes_namespace_v1.this.metadata[0].name
  }
  spec {
    hard = {
      pods = tostring(var.max_pods)
    }
  }
}

resource "kubernetes_config_map_v1" "config" {
  metadata {
    name      = "taquilla-config"
    namespace = kubernetes_namespace_v1.this.metadata[0].name
    labels    = local.etiquetas
  }
  data = {
    NODE_ENV  = var.entorno == "prod" ? "production" : "development"
    LOG_LEVEL = var.entorno == "prod" ? "info" : "debug"
  }
}

# La contraseña existe solo mientras dura el apply: ni el plan ni el estado la guardan.
ephemeral "random_password" "postgres" {
  length  = 24
  special = false
}

resource "kubernetes_secret_v1" "postgres" {
  metadata {
    name      = "postgres"
    namespace = kubernetes_namespace_v1.this.metadata[0].name
    labels    = local.etiquetas
  }
  data_wo = {
    POSTGRES_PASSWORD = ephemeral.random_password.postgres.result
  }
  data_wo_revision = var.revision_clave
}
