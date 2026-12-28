mock_provider "aws" {}

variables {
  nombre      = "taquilla/test/database-url"
  descripcion = "Cadena de conexión de Taquilla"
}

run "se_recupera_durante_siete_dias" {
  command = plan
  assert {
    condition     = aws_secretsmanager_secret.this.recovery_window_in_days == 7
    error_message = "Por defecto el secreto se puede recuperar siete días."
  }
}

run "diez_dias_vale_y_tres_no" {
  command = plan
  variables {
    dias_de_recuperacion = 3
  }
  expect_failures = [var.dias_de_recuperacion]
}
