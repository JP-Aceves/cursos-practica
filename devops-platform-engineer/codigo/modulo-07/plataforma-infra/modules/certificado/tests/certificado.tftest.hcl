mock_provider "aws" {}

variables {
  dominio = "taquilla.example.com"
  zona_id = "Z0123456789ABCDEFGHIJ"
}

run "se_valida_por_dns" {
  command = plan
  assert {
    condition     = aws_acm_certificate.this.validation_method == "DNS"
    error_message = "El certificado se valida por DNS."
  }
}

run "el_dominio_va_en_el_certificado" {
  command = plan
  assert {
    condition     = aws_acm_certificate.this.domain_name == "taquilla.example.com"
    error_message = "El certificado debe ser del dominio pedido."
  }
}
