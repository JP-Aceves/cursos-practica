output "namespaces" {
  description = "Namespaces creados, por entorno."
  value       = { for k, m in module.entorno : k => m.namespace }
}
