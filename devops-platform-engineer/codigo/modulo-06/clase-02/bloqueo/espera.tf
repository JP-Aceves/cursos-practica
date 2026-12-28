# Solo para ver un bloqueo: copia este fichero a local/envs/dev. Cada apply tarda 25 segundos.
resource "terraform_data" "espera" {
  triggers_replace = [timestamp()]
  provisioner "local-exec" {
    command = "sleep 25"
  }
}
