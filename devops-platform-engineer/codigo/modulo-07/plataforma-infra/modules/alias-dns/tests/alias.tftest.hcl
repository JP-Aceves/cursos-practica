mock_provider "aws" {}

variables {
  dominio          = "taquilla.example.com"
  zona_id          = "Z0123456789ABCDEFGHIJ"
  balanceador_dns  = "plataforma-dev-1234.eu-west-1.elb.amazonaws.com"
  balanceador_zona = "Z32O12XQLNTSW2"
}

run "es_un_alias_de_tipo_a" {
  command = plan
  assert {
    condition     = aws_route53_record.alias.type == "A" && length(aws_route53_record.alias.alias) == 1
    error_message = "El registro debe ser un alias de tipo A."
  }
}
