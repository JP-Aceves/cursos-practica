# Un clúster de EKS en modo Auto: AWS gestiona nodos, balanceadores y almacenamiento.
data "aws_iam_policy_document" "confianza_cluster" {
  statement {
    actions = ["sts:AssumeRole", "sts:TagSession"]
    principals {
      type        = "Service"
      identifiers = ["eks.amazonaws.com"]
    }
  }
}

data "aws_iam_policy_document" "confianza_nodos" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "cluster" {
  name               = "${var.nombre}-cluster"
  assume_role_policy = data.aws_iam_policy_document.confianza_cluster.json
}

resource "aws_iam_role_policy_attachment" "cluster" {
  for_each = toset([
    "AmazonEKSClusterPolicy",
    "AmazonEKSComputePolicy",
    "AmazonEKSBlockStoragePolicyV2",
    "AmazonEKSLoadBalancingPolicy",
    "AmazonEKSNetworkingPolicy",
  ])
  role       = aws_iam_role.cluster.name
  policy_arn = "arn:aws:iam::aws:policy/${each.value}"
}

resource "aws_iam_role" "nodos" {
  name               = "${var.nombre}-nodos"
  assume_role_policy = data.aws_iam_policy_document.confianza_nodos.json
}

resource "aws_iam_role_policy_attachment" "nodos" {
  for_each = toset([
    "AmazonEKSWorkerNodeMinimalPolicy",
    "AmazonEC2ContainerRegistryPullOnly",
  ])
  role       = aws_iam_role.nodos.name
  policy_arn = "arn:aws:iam::aws:policy/${each.value}"
}

resource "aws_eks_cluster" "this" {
  name     = var.nombre
  version  = var.version_kubernetes
  role_arn = aws_iam_role.cluster.arn

  # Con Auto Mode no se instalan los complementos propios: los trae el modo.
  bootstrap_self_managed_addons = false

  access_config {
    authentication_mode = "API"
  }

  vpc_config {
    subnet_ids              = var.subredes_privadas
    endpoint_private_access = true
    endpoint_public_access  = var.acceso_publico
    public_access_cidrs     = var.acceso_publico ? var.cidrs_acceso_publico : null
  }

  compute_config {
    enabled       = true
    node_pools    = ["general-purpose"]
    node_role_arn = aws_iam_role.nodos.arn
  }

  kubernetes_network_config {
    elastic_load_balancing {
      enabled = true
    }
  }

  storage_config {
    block_storage {
      enabled = true
    }
  }

  lifecycle {
    precondition {
      condition     = !var.acceso_publico || length(var.cidrs_acceso_publico) > 0
      error_message = "Con acceso_publico hace falta al menos un rango en cidrs_acceso_publico."
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.cluster,
    aws_iam_role_policy_attachment.nodos,
  ]
}
