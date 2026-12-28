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

run "dos_roles_distintos" {
  command = plan
  assert {
    condition     = aws_iam_role.ejecucion.name != aws_iam_role.tarea.name
    error_message = "El rol de ejecución y el de tarea deben ser dos roles."
  }
  assert {
    condition     = jsondecode(aws_ecs_task_definition.this.container_definitions)[0].readonlyRootFilesystem == true
    error_message = "El sistema de ficheros del contenedor va de solo lectura."
  }
}

run "los_secretos_se_inyectan_y_el_permiso_va_sobre_el_secreto" {
  command = plan
  variables {
    secretos = {
      DATABASE_URL = "arn:aws:secretsmanager:eu-west-1:111122223333:secret:taquilla/test/database-url-AbCdEf::"
    }
  }
  assert {
    condition     = jsondecode(aws_ecs_task_definition.this.container_definitions)[0].secrets[0].name == "DATABASE_URL"
    error_message = "El secreto debe llegar como variable DATABASE_URL."
  }
  assert {
    condition     = length(aws_iam_role_policy.ejecucion_secretos) == 1
    error_message = "El rol de ejecución necesita permiso para leer ese secreto."
  }
}

run "sin_secretos_no_hay_permiso_de_secretos" {
  command = plan
  assert {
    condition     = length(aws_iam_role_policy.ejecucion_secretos) == 0
    error_message = "Sin secretos no debe crearse la política de lectura."
  }
}

run "con_certificado_el_80_redirige" {
  command = plan
  variables {
    certificado_arn = "arn:aws:acm:eu-west-1:111122223333:certificate/00000000-0000-0000-0000-000000000000"
  }
  assert {
    condition     = length(aws_lb_listener.https) == 1 && aws_lb_listener.http.default_action[0].type == "redirect"
    error_message = "Con certificado debe haber listener 443 y el 80 debe redirigir."
  }
}
