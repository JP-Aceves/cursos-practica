mock_provider "snowflake" {}

run "el_almacen_de_carga_se_apaga_solo" {
  command = plan

  assert {
    condition     = snowflake_warehouse.carga.auto_suspend == 60 && snowflake_warehouse.carga.warehouse_size == "XSMALL"
    error_message = "Un almacén grande y siempre encendido es la factura más cara."
  }
}

run "hay_un_esquema_por_capa" {
  command = plan

  assert {
    condition     = toset([for s in snowflake_schema.capa : s.name]) == toset(["BRONZE", "SILVER", "GOLD"])
    error_message = "Faltan capas."
  }
}
