mock_provider "databricks" {}

run "una_capa_por_esquema" {
  command = plan

  assert {
    condition     = toset(keys(databricks_schema.capa)) == toset(["bronze", "silver", "gold"])
    error_message = "Faltan capas."
  }
}

run "los_analistas_solo_ven_gold" {
  command = plan

  assert {
    condition     = one(databricks_grants.gold.grant).privileges == toset(["USE_SCHEMA", "SELECT"])
    error_message = "Solo lectura de gold."
  }
}
