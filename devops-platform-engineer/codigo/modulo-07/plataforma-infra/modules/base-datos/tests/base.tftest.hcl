mock_provider "aws" {}

variables {
  nombre            = "plataforma-test-taquilla"
  vpc_id            = "vpc-0123456789abcdef0"
  subredes_privadas = ["subnet-cccc", "subnet-dddd"]
  sg_cliente_id     = "sg-0123456789abcdef0"
  version_postgres  = "18"
}

run "la_contrasena_la_gestiona_rds" {
  command = plan
  assert {
    condition     = aws_db_instance.this.manage_master_user_password == true && aws_db_instance.this.password == null
    error_message = "La contraseña debe gestionarla RDS y no aparecer en Terraform."
  }
}

run "no_es_publica_y_va_cifrada" {
  command = plan
  assert {
    condition     = aws_db_instance.this.publicly_accessible == false && aws_db_instance.this.storage_encrypted
    error_message = "La base de datos debe ser privada y cifrada."
  }
}

run "en_prod_queda_copia_final" {
  command = plan
  variables {
    sin_copia_final = false
    proteger        = true
    multi_az        = true
  }
  assert {
    condition     = aws_db_instance.this.final_snapshot_identifier == "plataforma-test-taquilla-final" && aws_db_instance.this.deletion_protection && aws_db_instance.this.multi_az
    error_message = "Producción debe dejar copia final, estar protegida y ser multi-AZ."
  }
}

run "una_zona_no_vale" {
  command = plan
  variables {
    subredes_privadas = ["subnet-cccc"]
  }
  expect_failures = [var.subredes_privadas]
}
