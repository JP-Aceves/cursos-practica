mock_provider "aws" {
  # El mock rellena los atributos calculados con texto aleatorio, y aws_iam_role exige
  # que assume_role_policy sea un JSON de verdad: se le da uno.
  mock_data "aws_iam_policy_document" {
    defaults = {
      json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}"
    }
  }
}

variables {
  nombre            = "plataforma-test-taquilla"
  region            = "eu-west-1"
  vpc_id            = "vpc-0123456789abcdef0"
  subredes_publicas = ["subnet-aaaa", "subnet-bbbb"]
  subredes_privadas = ["subnet-cccc", "subnet-dddd"]
  imagen            = "111122223333.dkr.ecr.eu-west-1.amazonaws.com/taquilla/api@sha256:0000000000000000000000000000000000000000000000000000000000000000"
}

run "las_tareas_no_tienen_ip_publica" {
  command = plan
  assert {
    condition     = aws_ecs_service.this.network_configuration[0].assign_public_ip == false
    error_message = "Las tareas viven en subredes privadas, sin IP pública."
  }
}

run "dos_replicas_por_defecto" {
  command = plan
  assert {
    condition     = aws_ecs_service.this.desired_count == 2
    error_message = "Por defecto el servicio mantiene dos tareas."
  }
}

run "el_despliegue_revierte_solo" {
  command = plan
  assert {
    condition     = aws_ecs_service.this.deployment_circuit_breaker[0].enable && aws_ecs_service.this.deployment_circuit_breaker[0].rollback
    error_message = "El circuit breaker debe estar activo con vuelta atrás."
  }
}

run "la_imagen_va_por_digest" {
  command = plan
  variables {
    imagen = "111122223333.dkr.ecr.eu-west-1.amazonaws.com/taquilla/api:latest"
  }
  expect_failures = [var.imagen]
}
