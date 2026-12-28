mock_provider "aws" {
  # Sin esto, el mock da texto aleatorio como JSON y aws_iam_role_policy lo rechaza.
  mock_data "aws_iam_policy_document" {
    defaults = {
      json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}"
    }
  }
}

variables {
  nombre        = "plataforma-test-plan"
  proveedor_arn = "arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com"
  subs          = ["repo:acme@123456/plataforma-infra@456789:environment:test-plan"]
}

run "la_confianza_exige_aud_y_sub" {
  command = plan
  assert {
    condition     = length(data.aws_iam_policy_document.confianza.statement[0].condition) == 2
    error_message = "La confianza debe comprobar aud y sub."
  }
}

run "el_plan_lee_el_estado_y_solo_escribe_el_bloqueo" {
  command = plan
  variables {
    estado = { bucket = "plataforma-tfstate-test", clave = "plataforma/test/terraform.tfstate" }
  }
  assert {
    condition     = !contains(data.aws_iam_policy_document.estado[0].statement[1].actions, "s3:PutObject")
    error_message = "El rol del plan no puede sobrescribir el estado."
  }
  assert {
    condition     = contains(data.aws_iam_policy_document.estado[0].statement[2].actions, "s3:PutObject")
    error_message = "El rol del plan tiene que poder crear el .tflock: plan bloquea el estado."
  }
}

run "el_apply_escribe_el_estado" {
  command = plan
  variables {
    subs   = ["repo:acme@123456/plataforma-infra@456789:environment:test"]
    estado = { bucket = "plataforma-tfstate-test", clave = "plataforma/test/terraform.tfstate", escribe = true }
  }
  assert {
    condition     = contains(data.aws_iam_policy_document.estado[0].statement[1].actions, "s3:PutObject")
    error_message = "El rol que aplica tiene que poder escribir el estado."
  }
}

run "sin_estado_no_hay_politica_del_estado" {
  command = plan
  assert {
    condition     = length(aws_iam_role_policy.estado) == 0
    error_message = "Un rol que no usa Terraform (despliegue) no debe tocar el estado."
  }
}

run "un_comodin_en_el_sub_se_rechaza" {
  command = plan
  variables {
    subs = ["repo:acme@123456/*:environment:test"]
  }
  expect_failures = [var.subs]
}

run "un_sub_sin_entorno_se_rechaza" {
  command = plan
  variables {
    subs = ["repo:acme@123456/plataforma-infra@456789:ref:refs/heads/main"]
  }
  expect_failures = [var.subs]
}

run "sin_subs_se_rechaza" {
  command = plan
  variables {
    subs = []
  }
  expect_failures = [var.subs]
}

run "con_politica_propia_se_crea_una" {
  command = plan
  variables {
    politica_json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}"
  }
  assert {
    condition     = length(aws_iam_role_policy.propia) == 1
    error_message = "Con politica_json debe crearse una política en línea."
  }
}
