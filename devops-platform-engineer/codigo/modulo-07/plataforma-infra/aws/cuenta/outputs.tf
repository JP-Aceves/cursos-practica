output "proveedor_oidc_arn" {
  description = "ARN del proveedor OIDC de GitHub de la cuenta."
  value       = module.oidc.arn
}
