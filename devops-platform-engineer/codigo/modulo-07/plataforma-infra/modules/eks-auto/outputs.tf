output "nombre" {
  description = "Nombre del clúster, para aws eks update-kubeconfig."
  value       = aws_eks_cluster.this.name
}
