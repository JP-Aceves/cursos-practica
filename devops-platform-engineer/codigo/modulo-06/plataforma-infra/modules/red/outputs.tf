output "vpc_id" {
  description = "Identificador de la VPC."
  value       = aws_vpc.this.id
}

output "subredes_publicas" {
  description = "Identificadores de las subredes públicas, en el orden de las zonas."
  value       = [for z in var.zonas : aws_subnet.publica[z].id]
}

output "subredes_privadas" {
  description = "Identificadores de las subredes privadas, en el orden de las zonas."
  value       = [for z in var.zonas : aws_subnet.privada[z].id]
}

output "puertas_nat" {
  description = "Número de puertas NAT que crea la red (cada una cuesta dinero por hora)."
  value       = length(local.zonas_nat)
}
