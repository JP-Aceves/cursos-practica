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
