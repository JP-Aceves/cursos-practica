terraform {
  # Cifrado del estado: una función propia de OpenTofu. Terraform no entiende este bloque.
  encryption {
    key_provider "pbkdf2" "clave" {
      passphrase = var.frase
    }
    method "aes_gcm" "estado" {
      keys = key_provider.pbkdf2.clave
    }
    state {
      method = method.aes_gcm.estado
    }
    plan {
      method = method.aes_gcm.estado
    }
  }
}

variable "frase" {
  type        = string
  sensitive   = true
  description = "Frase de paso de al menos 16 caracteres. No se escribe en el código."
}

resource "terraform_data" "ejemplo" {
  input = "valor-que-acaba-en-el-estado"
}
