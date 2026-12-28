variable "entorno" {
  type        = string
  description = "Entorno cuyo estado guarda el bucket: dev o prod. Un bucket por entorno, mejor en otra cuenta."
  validation {
    condition     = contains(["dev", "prod"], var.entorno)
    error_message = "entorno solo admite dev o prod."
  }
}

variable "sufijo" {
  type        = string
  description = "Sufijo propio de tu cuenta: los nombres de bucket son únicos en todo S3."
  default     = ""
}
