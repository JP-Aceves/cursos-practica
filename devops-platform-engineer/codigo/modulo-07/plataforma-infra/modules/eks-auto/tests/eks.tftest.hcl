mock_provider "aws" {
  mock_data "aws_iam_policy_document" {
    defaults = {
      json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}"
    }
  }
}

variables {
  nombre             = "plataforma-test-eks"
  version_kubernetes = "1.37"
  subredes_privadas  = ["subnet-cccc", "subnet-dddd"]
}

run "auto_mode_activa_computo_red_y_disco" {
  command = plan
  assert {
    condition = (
      aws_eks_cluster.this.compute_config[0].enabled &&
      aws_eks_cluster.this.kubernetes_network_config[0].elastic_load_balancing[0].enabled &&
      aws_eks_cluster.this.storage_config[0].block_storage[0].enabled
    )
    error_message = "Auto Mode debe activar computo, balanceadores y almacenamiento a la vez."
  }
}

run "la_api_es_privada_por_defecto" {
  command = plan
  assert {
    condition     = aws_eks_cluster.this.vpc_config[0].endpoint_public_access == false
    error_message = "El endpoint de la API no debe ser público por defecto."
  }
}

run "cinco_politicas_en_el_cluster_y_dos_en_los_nodos" {
  command = plan
  assert {
    condition     = length(aws_iam_role_policy_attachment.cluster) == 5 && length(aws_iam_role_policy_attachment.nodos) == 2
    error_message = "El rol del clúster lleva cinco políticas gestionadas y el de los nodos, dos."
  }
}

run "abrir_la_api_a_todo_internet_se_rechaza" {
  command = plan
  variables {
    acceso_publico       = true
    cidrs_acceso_publico = ["0.0.0.0/0"]
  }
  expect_failures = [var.cidrs_acceso_publico]
}

run "acceso_publico_sin_rango_se_rechaza" {
  command = plan
  variables {
    acceso_publico = true
  }
  expect_failures = [aws_eks_cluster.this]
}
