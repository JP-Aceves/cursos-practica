mock_provider "aws" {}

variables {
  nombre = "plataforma-test"
  zonas  = ["eu-west-1a", "eu-west-1b"]
}

run "una_nat_compartida" {
  command = plan
  variables {
    nat = "una"
  }
  assert {
    condition     = length(aws_nat_gateway.this) == 1
    error_message = "Con nat = una debe haber una sola puerta NAT."
  }
  assert {
    condition     = length(aws_subnet.publica) == 2 && length(aws_subnet.privada) == 2
    error_message = "Debe haber una subred pública y una privada por zona."
  }
}

run "una_nat_por_zona" {
  command = plan
  variables {
    nat = "por_zona"
  }
  assert {
    condition     = length(aws_nat_gateway.this) == 2
    error_message = "Con nat = por_zona debe haber una puerta NAT en cada zona."
  }
}

run "sin_nat" {
  command = plan
  variables {
    nat = "ninguna"
  }
  assert {
    condition     = length(aws_nat_gateway.this) == 0 && length(aws_eip.nat) == 0
    error_message = "Con nat = ninguna no debe haber puertas NAT ni IP elásticas."
  }
}

run "subredes_no_se_pisan" {
  command = plan
  variables {
    nat = "una"
  }
  assert {
    condition     = aws_subnet.publica["eu-west-1a"].cidr_block == "10.0.0.0/24" && aws_subnet.privada["eu-west-1a"].cidr_block == "10.0.10.0/24"
    error_message = "Las subredes deben salir de cidrsubnet con los desplazamientos 0 y 10."
  }
}

run "una_sola_zona_no_vale" {
  command = plan
  variables {
    zonas = ["eu-west-1a"]
  }
  expect_failures = [var.zonas]
}

run "endpoint_de_s3_por_defecto" {
  command = plan
  variables {
    nat = "una"
  }
  assert {
    condition     = length(aws_vpc_endpoint.s3) == 1 && aws_vpc_endpoint.s3[0].vpc_endpoint_type == "Gateway"
    error_message = "Debe haber un endpoint Gateway hacia S3."
  }
}

run "cada_nat_lleva_su_ip_elastica" {
  command = plan
  variables {
    nat = "por_zona"
  }
  assert {
    condition     = length(aws_eip.nat) == 2
    error_message = "Dos puertas NAT necesitan dos IP elásticas."
  }
}

run "las_privadas_salen_por_la_nat_y_las_publicas_por_el_igw" {
  command = plan
  variables {
    nat = "una"
  }
  assert {
    condition     = length(aws_route.privada_nat) == 2 && aws_route.publica_internet.destination_cidr_block == "0.0.0.0/0"
    error_message = "Cada tabla privada debe llevar una ruta por defecto hacia la NAT, y la pública otra hacia el internet gateway."
  }
}

run "sin_nat_las_privadas_no_tienen_ruta_a_internet" {
  command = plan
  variables {
    nat = "ninguna"
  }
  assert {
    condition     = length(aws_route.privada_nat) == 0
    error_message = "Con nat = ninguna las tablas privadas no deben tener ruta por defecto."
  }
}
