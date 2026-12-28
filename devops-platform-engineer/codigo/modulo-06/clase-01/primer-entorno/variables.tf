variable "prefijo" {
  type        = string
  description = "Prefijo de los nombres de lo que se crea."
  default     = "taquilla"
}

variable "reinicio" {
  type        = string
  description = "Política de reinicio del contenedor: no o unless-stopped."
  default     = "no"
}
