mock_provider "kubernetes" {}

# random va de verdad (no necesita credenciales): los mocks no admiten recursos efímeros.

variables {
  prefijo = "prueba"
}

run "el_namespace_lleva_prefijo_y_entorno" {
  command = plan
  variables {
    entorno = "prod"
  }
  assert {
    condition     = kubernetes_namespace_v1.this.metadata[0].name == "prueba-prod"
    error_message = "El namespace debe llamarse prefijo-entorno."
  }
}

run "prod_usa_la_configuracion_de_produccion" {
  command = plan
  variables {
    entorno = "prod"
  }
  assert {
    condition     = kubernetes_config_map_v1.config.data["NODE_ENV"] == "production" && kubernetes_config_map_v1.config.data["LOG_LEVEL"] == "info"
    error_message = "prod debe usar NODE_ENV=production y LOG_LEVEL=info."
  }
}

run "dev_usa_la_configuracion_de_desarrollo" {
  command = plan
  variables {
    entorno = "dev"
  }
  assert {
    condition     = kubernetes_config_map_v1.config.data["NODE_ENV"] == "development"
    error_message = "dev debe usar NODE_ENV=development."
  }
}
