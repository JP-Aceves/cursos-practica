variable "responsable" {
  type        = string
  description = "Persona o equipo responsable de lo que se crea: va en la etiqueta Owner."
}

variable "correos_presupuesto" {
  type        = list(string)
  description = "Correos que reciben los avisos del presupuesto."
}

variable "limite_mensual_usd" {
  type        = number
  description = "Límite mensual del presupuesto de la cuenta, en dólares."
  default     = 10
}

variable "cuenta_id" {
  type        = string
  description = "Cuenta de AWS de doce dígitos."
}

variable "usuario_identity_center" {
  type        = string
  description = "UserId de tu usuario en IAM Identity Center. Vacío: no se crea la asignación."
  default     = ""
}
