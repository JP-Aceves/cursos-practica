output "fqdn" {
  description = "Dirección final del servicio."
  value       = aws_route53_record.alias.fqdn
}
