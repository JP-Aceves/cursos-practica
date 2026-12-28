variable "kubeconfig" {
  type        = string
  description = "Ruta del kubeconfig del clúster de kind."
  default     = "~/.kube/config"
}

variable "contexto" {
  type        = string
  description = "Contexto del kubeconfig: el del clúster de kind."
  default     = "kind-iac"
}

variable "prefijo" {
  type        = string
  description = "Prefijo de los namespaces."
  default     = "taquilla"
}
