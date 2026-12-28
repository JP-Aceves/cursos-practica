variable "dominio" {
  type        = string
  description = "Nombre completo del certificado, por ejemplo taquilla.example.com."
}

variable "zona_id" {
  type        = string
  description = "Identificador de la zona alojada de Route 53 que contiene el dominio."
}
