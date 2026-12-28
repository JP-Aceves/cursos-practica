output "arn" {
  description = "ARN del proveedor OIDC de GitHub en esta cuenta."
  value       = aws_iam_openid_connect_provider.github.arn
}
