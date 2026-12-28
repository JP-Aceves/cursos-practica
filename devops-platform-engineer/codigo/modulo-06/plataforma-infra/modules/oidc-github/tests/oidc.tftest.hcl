mock_provider "aws" {
  # Sin esto, el mock da texto aleatorio como JSON y aws_iam_role_policy lo rechaza (como en servicio-ecs).
  mock_data "aws_iam_policy_document" {
    defaults = {
      json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}"
    }
  }
}

variables {
  nombre = "plataforma-test-pipeline"
  estado = {
    bucket = "plataforma-tfstate-test"
    clave  = "plataforma/test/terraform.tfstate"
  }
}

run "la_confianza_exige_aud_y_sub_y_solo_aplicar_escribe" {
  command = plan
  variables {
    roles = {
      plan    = { subs = ["repo:acme@123456/plataforma-infra@456789:environment:test-plan"] }
      aplicar = { subs = ["repo:acme@123456/plataforma-infra@456789:environment:test"], escribe = true }
    }
  }
  assert {
    condition     = length(data.aws_iam_policy_document.confianza["plan"].statement[0].condition) == 2
    error_message = "La confianza debe comprobar aud y sub."
  }
  assert {
    condition     = !contains(data.aws_iam_policy_document.estado["plan"].statement[1].actions, "s3:PutObject")
    error_message = "El rol del plan no puede sobrescribir el estado."
  }
  assert {
    condition     = contains(data.aws_iam_policy_document.estado["aplicar"].statement[1].actions, "s3:PutObject")
    error_message = "El rol que aplica tiene que poder escribir el estado."
  }
}

run "un_comodin_en_el_sub_se_rechaza" {
  command = plan
  variables {
    roles = { plan = { subs = ["repo:acme@123456/*:environment:prod"] } }
  }
  expect_failures = [var.roles]
}

run "un_sub_sin_entorno_se_rechaza" {
  command = plan
  variables {
    roles = { aplicar = { subs = ["repo:acme@123456/plataforma-infra@456789:ref:refs/heads/main"] } }
  }
  expect_failures = [var.roles]
}

run "sin_subs_se_rechaza" {
  command = plan
  variables {
    roles = { plan = { subs = [] } }
  }
  expect_failures = [var.roles]
}
