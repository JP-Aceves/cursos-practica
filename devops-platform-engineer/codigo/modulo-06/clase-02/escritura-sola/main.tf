# Camino 1: un recurso normal. El valor acaba en el estado.
resource "random_password" "normal" {
  length  = 20
  special = false
}

resource "kubernetes_secret_v1" "normal" {
  metadata {
    name      = "clave-normal"
    namespace = "default"
  }
  data = {
    clave = random_password.normal.result
  }
}

# Camino 2: un recurso efímero y un atributo de solo escritura. El valor no se guarda.
ephemeral "random_password" "efimera" {
  length  = 20
  special = false
}

resource "kubernetes_secret_v1" "solo_escritura" {
  metadata {
    name      = "clave-solo-escritura"
    namespace = "default"
  }
  data_wo = {
    clave = ephemeral.random_password.efimera.result
  }
  data_wo_revision = 1
}
