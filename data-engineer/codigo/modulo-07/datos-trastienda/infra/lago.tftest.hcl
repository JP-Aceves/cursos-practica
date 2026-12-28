mock_provider "google" {}

variables {
  proyecto = "trastienda-prueba"
}

run "el_bucket_es_privado_y_conserva_versiones" {
  command = plan

  assert {
    condition     = google_storage_bucket.lago.name == "trastienda-prueba-trastienda-lago"
    error_message = "El bucket debe llevar el proyecto en el nombre."
  }

  assert {
    condition     = google_storage_bucket.lago.public_access_prevention == "enforced"
    error_message = "El bucket no puede ser público."
  }

  assert {
    condition     = google_storage_bucket.lago.uniform_bucket_level_access
    error_message = "Sin ACL por objeto: el acceso se decide por IAM."
  }

  assert {
    condition     = one(google_storage_bucket.lago.versioning).enabled
    error_message = "Sin versiones no se recupera un borrado."
  }
}

run "hay_una_base_por_capa_en_la_misma_ubicacion" {
  command = plan

  assert {
    condition     = toset(keys(google_bigquery_dataset.capa)) == toset(["bronze", "gold", "silver"])
    error_message = "Faltan capas."
  }

  assert {
    condition     = alltrue([for d in google_bigquery_dataset.capa : d.location == google_storage_bucket.lago.location])
    error_message = "Bucket y datasets deben vivir en la misma ubicación."
  }
}

run "los_analistas_solo_leen_gold" {
  command = plan

  assert {
    condition     = google_bigquery_dataset_iam_member.analistas_leen_gold.role == "roles/bigquery.dataViewer"
    error_message = "Los analistas leen, no escriben."
  }
}

run "borrar_con_datos_solo_en_laboratorio" {
  command = plan

  assert {
    condition     = google_storage_bucket.lago.force_destroy == false
    error_message = "Por defecto, un bucket con datos no se borra."
  }
}

run "en_laboratorio_si_se_puede_borrar" {
  command = plan

  variables {
    laboratorio = true
  }

  assert {
    condition     = google_storage_bucket.lago.force_destroy
    error_message = "En laboratorio se destruye todo."
  }
}

run "un_proyecto_mal_escrito_falla_antes_de_planear" {
  command = plan

  variables {
    proyecto = "Mi Proyecto"
  }

  expect_failures = [var.proyecto]
}
