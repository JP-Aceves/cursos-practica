resource "google_storage_bucket" "lago" {
  name                        = "${var.proyecto}-trastienda-lago"
  location                    = var.ubicacion
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = var.laboratorio

  versioning {
    enabled = true
  }

  lifecycle_rule {
    condition {
      age        = 30
      with_state = "ARCHIVED"
    }
    action {
      type = "Delete"
    }
  }
}

# Una base por capa: quien lee gold no ve bronze.
resource "google_bigquery_dataset" "capa" {
  for_each = toset(["bronze", "silver", "gold"])

  dataset_id                 = each.key
  location                   = var.ubicacion
  delete_contents_on_destroy = var.laboratorio

  labels = {
    capa = each.key
  }
}

resource "google_bigquery_dataset_iam_member" "analistas_leen_gold" {
  dataset_id = google_bigquery_dataset.capa["gold"].dataset_id
  role       = "roles/bigquery.dataViewer"
  member     = var.analistas
}
