output "arn" {
  description = "ARN del certificado, ya validado, para el listener HTTPS."
  value       = aws_acm_certificate_validation.this.certificate_arn
}
