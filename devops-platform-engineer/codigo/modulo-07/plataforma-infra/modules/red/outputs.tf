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

output "ips_nat" {
  description = "Número de IP elásticas de las puertas NAT: cada IPv4 pública se cobra por hora."
  value       = length(aws_eip.nat)
}

output "tablas_privadas" {
  description = "Tablas de rutas de las subredes privadas, por zona."
  value       = { for z, r in aws_route_table.privada : z => r.id }
}
