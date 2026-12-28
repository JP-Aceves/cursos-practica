mock_provider "aws" {
  # El mock de la lectura no inventa listas: se le da una instancia de Identity Center.
  mock_data "aws_ssoadmin_instances" {
    defaults = {
      arns               = ["arn:aws:sso:::instance/ssoins-0123456789abcdef"]
      identity_store_ids = ["d-0123456789"]
    }
  }
}

variables {
  usuario_id = "11111111-2222-3333-4444-555555555555"
  cuenta_id  = "111122223333"
}

run "sesion_corta_por_defecto" {
  command = plan
  assert {
    condition     = aws_ssoadmin_permission_set.admin_lab.session_duration == "PT4H"
    error_message = "La sesión por defecto debe durar cuatro horas."
  }
}

run "la_cuenta_son_doce_digitos" {
  command = plan
  variables {
    cuenta_id = "1234"
  }
  expect_failures = [var.cuenta_id]
}
