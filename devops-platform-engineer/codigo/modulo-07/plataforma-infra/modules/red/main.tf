locals {
  zonas = { for i, z in var.zonas : z => i }
  # Zonas que llevan puerta NAT: ninguna, la primera o todas.
  zonas_nat = var.nat == "ninguna" ? [] : (var.nat == "una" ? [var.zonas[0]] : var.zonas)
}

resource "aws_vpc" "this" {
  cidr_block           = var.cidr
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags                 = { Name = var.nombre }
}

resource "aws_internet_gateway" "this" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = var.nombre }
}

resource "aws_subnet" "publica" {
  for_each          = local.zonas
  vpc_id            = aws_vpc.this.id
  availability_zone = each.key
  cidr_block        = cidrsubnet(var.cidr, 8, each.value)
  tags              = { Name = "${var.nombre}-publica-${each.key}" }
}

resource "aws_subnet" "privada" {
  for_each          = local.zonas
  vpc_id            = aws_vpc.this.id
  availability_zone = each.key
  cidr_block        = cidrsubnet(var.cidr, 8, each.value + 10)
  tags              = { Name = "${var.nombre}-privada-${each.key}" }
}

# Las rutas por defecto van en recursos aws_route y no en bloques route dentro de la tabla:
# quitar un bloque route no borra la ruta ya creada (solo route = [] lo hace), y un recurso aws_route sí se destruye.
resource "aws_route_table" "publica" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = "${var.nombre}-publica" }
}

resource "aws_route" "publica_internet" {
  route_table_id         = aws_route_table.publica.id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.this.id
}

resource "aws_route_table_association" "publica" {
  for_each       = local.zonas
  subnet_id      = aws_subnet.publica[each.key].id
  route_table_id = aws_route_table.publica.id
}

resource "aws_eip" "nat" {
  for_each = toset(local.zonas_nat)
  domain   = "vpc"
  tags     = { Name = "${var.nombre}-nat-${each.key}" }
}

resource "aws_nat_gateway" "this" {
  for_each      = toset(local.zonas_nat)
  allocation_id = aws_eip.nat[each.key].id
  subnet_id     = aws_subnet.publica[each.key].id
  tags          = { Name = "${var.nombre}-${each.key}" }
  depends_on    = [aws_internet_gateway.this]
}

resource "aws_route_table" "privada" {
  for_each = local.zonas
  vpc_id   = aws_vpc.this.id
  tags     = { Name = "${var.nombre}-privada-${each.key}" }
}

# Sin NAT no hay ruta por defecto: las subredes privadas no salen a internet.
resource "aws_route" "privada_nat" {
  for_each               = var.nat == "ninguna" ? {} : local.zonas
  route_table_id         = aws_route_table.privada[each.key].id
  destination_cidr_block = "0.0.0.0/0"
  nat_gateway_id         = aws_nat_gateway.this[var.nat == "una" ? var.zonas[0] : each.key].id
}

resource "aws_route_table_association" "privada" {
  for_each       = local.zonas
  subnet_id      = aws_subnet.privada[each.key].id
  route_table_id = aws_route_table.privada[each.key].id
}

# Endpoint de tipo Gateway hacia S3: el tráfico a S3 no pasa por la NAT y no se cobra.
data "aws_region" "actual" {}

resource "aws_vpc_endpoint" "s3" {
  count             = var.endpoint_s3 ? 1 : 0
  vpc_id            = aws_vpc.this.id
  service_name      = "com.amazonaws.${data.aws_region.actual.region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = [for r in aws_route_table.privada : r.id]
  tags              = { Name = "${var.nombre}-s3" }
}
