variable "nombre" {
  type        = string
  description = "Nombre del servidor, por ejemplo plataforma-dev-bastion."
}

variable "vpc_id" {
  type        = string
  description = "VPC donde vive el servidor."
}

variable "subred_id" {
  type        = string
  description = "Subred del servidor. Privada salvo que haya una razón."
}

variable "tipo" {
  type        = string
  description = "Tipo de instancia."
  default     = "t4g.micro"
}

variable "arquitectura" {
  type        = string
  description = "arm64 o x86_64: debe coincidir con el tipo de instancia (t4g es arm64)."
  default     = "arm64"
  validation {
    condition     = contains(["arm64", "x86_64"], var.arquitectura)
    error_message = "arquitectura solo admite arm64 o x86_64."
  }
}

variable "ip_publica" {
  type        = bool
  description = "Si la instancia recibe una IPv4 pública (cada una cuesta por hora)."
  default     = false
}

variable "saltos_imds" {
  type        = number
  description = "Saltos de red permitidos al servicio de metadatos: 1 para la instancia; 2 si hay contenedores en ella."
  default     = 1
  validation {
    condition     = var.saltos_imds >= 1 && var.saltos_imds <= 2
    error_message = "saltos_imds solo admite 1 o 2."
  }
}

variable "disco_gb" {
  type        = number
  description = "Tamaño del disco raíz en GiB."
  default     = 8
}
