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

resource "aws_route_table" "publica" {
  vpc_id = aws_vpc.this.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.this.id
  }
  tags = { Name = "${var.nombre}-publica" }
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
  dynamic "route" {
    for_each = var.nat == "ninguna" ? [] : [1]
    content {
      cidr_block     = "0.0.0.0/0"
      nat_gateway_id = aws_nat_gateway.this[var.nat == "una" ? var.zonas[0] : each.key].id
    }
  }
  tags = { Name = "${var.nombre}-privada-${each.key}" }
}

resource "aws_route_table_association" "privada" {
  for_each       = local.zonas
  subnet_id      = aws_subnet.privada[each.key].id
  route_table_id = aws_route_table.privada[each.key].id
}
