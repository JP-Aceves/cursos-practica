output "bucket" {
  value = google_storage_bucket.lago.name
}

output "datasets" {
  value = sort([for d in google_bigquery_dataset.capa : d.dataset_id])
}
