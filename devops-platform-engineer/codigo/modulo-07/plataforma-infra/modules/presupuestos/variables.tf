variable "nombre" {
  type        = string
  description = "Nombre del presupuesto, por ejemplo lab-mensual."
}

variable "limite_usd" {
  type        = number
  description = "Límite mensual en dólares. Es un aviso, no un tope."
  validation {
    condition     = var.limite_usd > 0
    error_message = "El límite debe ser mayor que cero."
  }
}

variable "correos" {
  type        = list(string)
  description = "Correos que reciben los avisos."
  validation {
    condition     = length(var.correos) > 0
    error_message = "Hace falta al menos un correo: un presupuesto sin destinatario no avisa a nadie."
  }
}

variable "avisos_reales" {
  type        = list(number)
  description = "Porcentajes del límite que avisan con el gasto ya hecho."
  default     = [50, 80]
}
