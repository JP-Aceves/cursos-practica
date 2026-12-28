mock_provider "aws" {
  mock_data "aws_iam_policy_document" {
    defaults = {
      json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}"
    }
  }
}

variables {
  nombre    = "plataforma-test-servidor"
  vpc_id    = "vpc-0123456789abcdef0"
  subred_id = "subnet-aaaa"
}

run "imdsv2_obligatorio" {
  command = plan
  assert {
    condition     = aws_instance.this.metadata_options[0].http_tokens == "required"
    error_message = "IMDSv2 debe ser obligatorio (http_tokens = required)."
  }
}

run "un_salto_por_defecto" {
  command = plan
  assert {
    condition     = aws_instance.this.metadata_options[0].http_put_response_hop_limit == 1
    error_message = "Sin contenedores, el límite de saltos es 1."
  }
}

run "sin_ip_publica_y_sin_entrada" {
  command = plan
  assert {
    condition     = aws_instance.this.associate_public_ip_address == false
    error_message = "La instancia no lleva IP pública por defecto."
  }
}

run "el_disco_va_cifrado" {
  command = plan
  assert {
    condition     = aws_instance.this.root_block_device[0].encrypted
    error_message = "El disco raíz debe ir cifrado."
  }
}

run "tres_saltos_se_rechazan" {
  command = plan
  variables {
    saltos_imds = 3
  }
  expect_failures = [var.saltos_imds]
}
