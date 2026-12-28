# Un alias de Route 53 apunta el dominio al balanceador sin cobrar la consulta.
resource "aws_route53_record" "alias" {
  zone_id = var.zona_id
  name    = var.dominio
  type    = "A"
  alias {
    name                   = var.balanceador_dns
    zone_id                = var.balanceador_zona
    evaluate_target_health = true
  }
}
