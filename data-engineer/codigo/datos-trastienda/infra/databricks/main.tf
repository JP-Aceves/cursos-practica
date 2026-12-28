terraform {
  required_version = ">= 1.17.0"

  required_providers {
    databricks = {
      source  = "databricks/databricks"
      version = "~> 1.144"
    }
  }
}

variable "analistas" {
  type    = string
  default = "analistas"
}

resource "databricks_catalog" "trastienda" {
  name    = "trastienda"
  comment = "Datos de Trastienda: una capa por esquema."
}

resource "databricks_schema" "capa" {
  for_each = toset(["bronze", "silver", "gold"])

  catalog_name = databricks_catalog.trastienda.name
  name         = each.key
}

# Quien analiza lee gold y nada más.
resource "databricks_grants" "gold" {
  schema = "${databricks_catalog.trastienda.name}.${databricks_schema.capa["gold"].name}"

  grant {
    principal  = var.analistas
    privileges = ["USE_SCHEMA", "SELECT"]
  }
}
