resource "aws_acm_certificate" "this" {
  domain_name       = var.dominio
  validation_method = "DNS"
  lifecycle {
    create_before_destroy = true
  }
}

# ACM pide un registro CNAME para comprobar que el dominio es tuyo. Con un solo dominio
# el registro es uno; con varios, la clave del for_each tendría que ser un valor conocido antes del apply.
locals {
  validacion = tolist(aws_acm_certificate.this.domain_validation_options)[0]
}

resource "aws_route53_record" "validacion" {
  zone_id         = var.zona_id
  name            = local.validacion.resource_record_name
  type            = local.validacion.resource_record_type
  records         = [local.validacion.resource_record_value]
  ttl             = 60
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "this" {
  certificate_arn         = aws_acm_certificate.this.arn
  validation_record_fqdns = [aws_route53_record.validacion.fqdn]
}
