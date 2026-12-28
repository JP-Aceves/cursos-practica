output "bucket" {
  description = "Nombre del bucket del estado: va en el bloque backend s3 de la raíz del entorno."
  value       = aws_s3_bucket.estado.bucket
}
