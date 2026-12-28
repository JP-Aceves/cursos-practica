terraform {
  required_providers { aws = { source = "hashicorp/aws" } }
}

variable "nombre" { type = string }
variable "bloque" { type = string }
variable "zonas" { type = list(string) }
variable "nat_por_zona" {
  type        = bool
  description = "true: una salida por zona, aguanta que caiga una. false: una para todas, cuesta la mitad."
}

locals {
  capas    = { publica = 0, app = 10, datos = 20 } # huecos para meter otra capa en medio
  subredes = merge([for capa, base in local.capas : { for i, z in var.zonas : "${capa}-${z}" => { capa = capa, zona = z, numero = base + i } }]...)
  salidas  = var.nat_por_zona ? var.zonas : slice(var.zonas, 0, 1)
}

resource "aws_vpc" "esta" {
  cidr_block           = var.bloque
  enable_dns_hostnames = true
  tags                 = { Name = var.nombre }
}

resource "aws_subnet" "esta" {
  for_each          = local.subredes
  vpc_id            = aws_vpc.esta.id
  cidr_block        = cidrsubnet(var.bloque, 8, each.value.numero)
  availability_zone = each.value.zona
  tags              = { Name = each.key, capa = each.value.capa }
}

resource "aws_internet_gateway" "esta" {
  vpc_id = aws_vpc.esta.id
}

resource "aws_eip" "nat" {
  for_each = toset(local.salidas)
  domain   = "vpc"
}

resource "aws_nat_gateway" "esta" {
  for_each      = toset(local.salidas)
  allocation_id = aws_eip.nat[each.key].id
  subnet_id     = aws_subnet.esta["publica-${each.key}"].id
}

# Una tabla para lo público, una por zona para la aplicación y una para los datos, sin salida.
resource "aws_route_table" "publica" {
  vpc_id = aws_vpc.esta.id
  tags   = { Name = "publica" }
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.esta.id
  }
}

resource "aws_route_table" "app" {
  for_each = toset(var.zonas)
  vpc_id   = aws_vpc.esta.id
  tags     = { Name = "app-${each.key}" }
  route {
    cidr_block     = "0.0.0.0/0"
    nat_gateway_id = aws_nat_gateway.esta[contains(local.salidas, each.key) ? each.key : local.salidas[0]].id
  }
}

resource "aws_route_table" "datos" {
  vpc_id = aws_vpc.esta.id
  tags   = { Name = "datos" }
}

resource "aws_route_table_association" "esta" {
  for_each  = local.subredes
  subnet_id = aws_subnet.esta[each.key].id
  route_table_id = (each.value.capa == "publica" ? aws_route_table.publica.id :
  each.value.capa == "app" ? aws_route_table.app[each.value.zona].id : aws_route_table.datos.id)
}

# Las puertas sin salir a internet. Las de este tipo no cuestan nada.
data "aws_region" "aqui" {}

resource "aws_vpc_endpoint" "gratis" {
  for_each          = toset(["s3", "dynamodb"])
  vpc_id            = aws_vpc.esta.id
  service_name      = "com.amazonaws.${data.aws_region.aqui.region}.${each.key}"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = [for t in aws_route_table.app : t.id]
}

output "vpc" { value = aws_vpc.esta.id }
output "subredes" { value = { for k, s in aws_subnet.esta : k => s.id } }
output "salidas" { value = local.salidas }
