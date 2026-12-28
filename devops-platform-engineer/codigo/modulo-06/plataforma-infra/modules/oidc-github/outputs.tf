output "roles_arn" {
  description = "ARN de cada rol, por clave: el que el workflow pone en role-to-assume."
  value       = { for k, r in aws_iam_role.pipeline : k => r.arn }
}

output "proveedor_arn" {
  description = "ARN del proveedor OIDC de GitHub en la cuenta."
  value       = aws_iam_openid_connect_provider.github.arn
}
