mock_provider "aws" {}

run "etiquetas_inmutables_y_escaneo" {
  command = plan
  variables {
    nombre = "taquilla/api"
  }
  assert {
    condition     = aws_ecr_repository.this.image_tag_mutability == "IMMUTABLE"
    error_message = "Las etiquetas del registro deben ser inmutables."
  }
  assert {
    condition     = aws_ecr_repository.this.image_scanning_configuration[0].scan_on_push
    error_message = "El repositorio debe escanear al subir."
  }
}

run "la_politica_conserva_lo_pedido" {
  command = plan
  variables {
    nombre    = "taquilla/api"
    conservar = 5
  }
  assert {
    condition     = jsondecode(aws_ecr_lifecycle_policy.this.policy).rules[0].selection.countNumber == 5
    error_message = "La política de ciclo de vida debe conservar 5 imágenes."
  }
}
