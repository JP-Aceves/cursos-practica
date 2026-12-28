mock_provider "aws" {}

variables {
  nombre     = "lab-mensual"
  limite_usd = 10
  correos    = ["alumno@example.com"]
}

run "avisa_al_50_y_al_80_y_prevee_el_100" {
  command = plan
  assert {
    condition     = length(aws_budgets_budget.mensual.notification) == 3
    error_message = "Debe haber tres avisos: 50 %, 80 % y la previsión del 100 %."
  }
}

run "el_limite_va_como_texto_en_dolares" {
  command = plan
  assert {
    condition     = aws_budgets_budget.mensual.limit_amount == "10" && aws_budgets_budget.mensual.limit_unit == "USD"
    error_message = "El límite debe ser 10 USD."
  }
}

run "sin_correo_no_hay_presupuesto" {
  command = plan
  variables {
    correos = []
  }
  expect_failures = [var.correos]
}

run "limite_cero_se_rechaza" {
  command = plan
  variables {
    limite_usd = 0
  }
  expect_failures = [var.limite_usd]
}
