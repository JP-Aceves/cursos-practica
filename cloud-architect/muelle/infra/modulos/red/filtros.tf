resource "aws_security_group" "capa" {
  for_each    = toset(["balanceador", "app", "datos"])
  name        = "${var.nombre}-${each.key}"
  description = "Capa ${each.key}"
  vpc_id      = aws_vpc.esta.id
  tags        = { capa = each.key }
}

# Solo la primera capa nombra direcciones. Las demás nombran al grupo de antes.
resource "aws_vpc_security_group_ingress_rule" "internet" {
  security_group_id = aws_security_group.capa["balanceador"].id
  description       = "Clientes"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
}

resource "aws_vpc_security_group_ingress_rule" "cadena" {
  for_each                     = { app = ["balanceador", 8080], datos = ["app", 5432] }
  security_group_id            = aws_security_group.capa[each.key].id
  description                  = "Desde ${each.value[0]}"
  referenced_security_group_id = aws_security_group.capa[each.value[0]].id
  ip_protocol                  = "tcp"
  from_port                    = each.value[1]
  to_port                      = each.value[1]
}

resource "aws_vpc_security_group_egress_rule" "salida" {
  for_each          = toset(["balanceador", "app"])
  security_group_id = aws_security_group.capa[each.key].id
  description       = "Salida"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

output "grupos" { value = { for k, g in aws_security_group.capa : k => g.id } }
