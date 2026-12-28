run "produccion_aguanta_una_zona" {
  command = plan
  variables { entorno = "prod" }

  assert {
    condition     = length(module.red.salidas) == 2
    error_message = "Producción lleva una salida por zona."
  }
}

run "pruebas_ahorra" {
  command = plan
  variables { entorno = "pruebas" }

  assert {
    condition     = length(module.red.salidas) == 1
    error_message = "En pruebas basta una salida."
  }
}

run "entorno_inventado" {
  command = plan
  variables { entorno = "casa" }
  expect_failures = [var.entorno]
}
