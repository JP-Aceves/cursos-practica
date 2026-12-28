terraform {
  required_version = ">= 1.17.0"

  required_providers {
    snowflake = {
      source  = "snowflakedb/snowflake"
      version = "~> 2.23"
    }
  }
}

variable "capas" {
  type    = set(string)
  default = ["bronze", "silver", "gold"]
}

resource "snowflake_database" "trastienda" {
  name = "TRASTIENDA"
}

resource "snowflake_schema" "capa" {
  for_each = var.capas

  database = snowflake_database.trastienda.name
  name     = upper(each.key)
}

# El cómputo se paga por segundo mientras está encendido: pequeño y que se apague solo.
resource "snowflake_warehouse" "carga" {
  name           = "WH_CARGA"
  warehouse_size = "XSMALL"
  auto_suspend   = 60
  auto_resume    = true
}
