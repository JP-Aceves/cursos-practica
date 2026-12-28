mock_provider "aws" {
  override_data {
    target = data.aws_iam_policy_document.confia_sagemaker
    values = { json = "{}" }
  }
  override_data {
    target = data.aws_iam_policy_document.trabajo
    values = { json = "{}" }
  }
  override_data {
    target = data.aws_iam_policy_document.confia_github
    values = { json = "{}" }
  }
  override_data {
    target = data.aws_iam_policy_document.ci
    values = { json = "{}" }
  }
}

variables {
  sufijo = "prueba"
  repo   = "repo:cadena@1/compas@2"
}

run "el_trabajo_no_toca_todo" {
  command = plan
  assert {
    condition = alltrue([
      for s in data.aws_iam_policy_document.trabajo.statement :
      !contains(s.actions, "s3:*") && !contains(s.actions, "s3:DeleteObject")
    ])
    error_message = "El trabajo no debe poder borrar datos."
  }
}

run "solo_la_rama_principal" {
  command = plan
  assert {
    condition = anytrue([
      for c in data.aws_iam_policy_document.confia_github.statement[0].condition :
      endswith(c.variable, ":sub") && alltrue([for v in c.values : endswith(v, ":ref:refs/heads/main")])
    ])
    error_message = "Solo main puede lanzar trabajos."
  }
}

run "el_cubo_no_es_publico" {
  command = plan
  assert {
    condition     = aws_s3_bucket_public_access_block.datos.block_public_policy
    error_message = "El cubo tiene que estar cerrado."
  }
}
