output "namespace" {
  description = "Nombre del namespace del entorno."
  value       = kubernetes_namespace_v1.this.metadata[0].name
}
