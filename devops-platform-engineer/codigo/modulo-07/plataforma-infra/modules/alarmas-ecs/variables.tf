variable "nombre" {
  type        = string
  description = "Prefijo de las alarmas y del tema de avisos."
}

variable "cluster" {
  type        = string
  description = "Nombre del clúster de ECS."
}

variable "servicio" {
  type        = string
  description = "Nombre del servicio de ECS."
}

variable "correos" {
  type        = list(string)
  description = "Correos que reciben los avisos. Cada uno debe confirmar la suscripción."
  validation {
    condition     = length(var.correos) > 0
    error_message = "Una alarma sin destinatario no avisa a nadie."
  }
}

variable "umbral_cpu" {
  type        = number
  description = "Porcentaje de CPU usada sobre la reservada que dispara el aviso. Se fija midiendo."
  default     = 80
}

variable "umbral_memoria" {
  type        = number
  description = "Porcentaje de memoria usada sobre la reservada que dispara el aviso. Se fija midiendo."
  default     = 80
}
