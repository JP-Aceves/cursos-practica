mock_provider "aws" {}

run "nombre_sigue_la_convencion" {
  command = plan
  variables {
    entorno = "dev"
  }
  assert {
    condition     = output.nombre == "plataforma-dev-artefactos"
    error_message = "El nombre no sigue la convención."
  }
}

run "sufijo_de_la_cuenta" {
  command = plan
  variables {
    entorno = "prod"
    sufijo  = "123456"
  }
  assert {
    condition     = aws_s3_bucket.this.bucket == "plataforma-prod-artefactos-123456"
    error_message = "El sufijo no se añade al final."
  }
}

run "bloquea_el_acceso_publico" {
  command = plan
  variables {
    entorno = "dev"
  }
  assert {
    condition     = aws_s3_bucket_public_access_block.this.block_public_acls && aws_s3_bucket_public_access_block.this.restrict_public_buckets
    error_message = "El bucket debe bloquear el acceso público."
  }
}

run "rechaza_entornos_desconocidos" {
  command = plan
  variables {
    entorno = "staging"
  }
  expect_failures = [var.entorno]
}

run "la_politica_nombra_la_cuenta" {
  # Con mock_provider, apply no toca AWS: el ARN del bucket solo existe tras el apply simulado.
  command = apply
  variables {
    entorno = "dev"
  }
  # Sin override, el mock inventa el número de cuenta en cada ejecución.
  override_data {
    target = data.aws_caller_identity.actual
    values = {
      account_id = "111122223333"
    }
  }
  assert {
    condition     = jsondecode(aws_s3_bucket_policy.this.policy).Statement[1].Principal.AWS == "arn:aws:iam::111122223333:root"
    error_message = "La política debe dar lectura al root de la cuenta 111122223333."
  }
  assert {
    condition     = jsondecode(aws_s3_bucket_policy.this.policy).Statement[0].Condition.Bool["aws:SecureTransport"] == "false"
    error_message = "La política debe denegar el tráfico sin TLS."
  }
}

run "las_acl_estan_desactivadas" {
  command = plan
  variables {
    entorno = "dev"
  }
  assert {
    condition     = aws_s3_bucket_ownership_controls.this.rule[0].object_ownership == "BucketOwnerEnforced"
    error_message = "La propiedad de objetos debe ser BucketOwnerEnforced (sin ACL)."
  }
}

run "cero_dias_se_rechaza" {
  command = plan
  variables {
    entorno            = "dev"
    dias_a_infrecuente = 0
  }
  expect_failures = [var.dias_a_infrecuente]
}
