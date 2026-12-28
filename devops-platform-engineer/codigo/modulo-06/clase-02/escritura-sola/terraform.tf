terraform {
  required_version = "~> 1.16.0"

  required_providers {
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 3.5"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.9"
    }
  }
}

provider "kubernetes" {
  config_path    = var.kubeconfig
  config_context = var.contexto
}

variable "kubeconfig" {
  type    = string
  default = "~/.kube/config"
}

variable "contexto" {
  type    = string
  default = "kind-iac"
}
