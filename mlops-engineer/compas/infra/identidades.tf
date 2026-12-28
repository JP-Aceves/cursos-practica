# Dos identidades: la del trabajo que entrena y la de quien lo lanza.

data "aws_iam_policy_document" "confia_sagemaker" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["sagemaker.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "trabajo" {
  name               = "compas-trabajo"
  assume_role_policy = data.aws_iam_policy_document.confia_sagemaker.json
}

data "aws_iam_policy_document" "trabajo" {
  statement {
    sid       = "LeeLasFotos"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.datos.arn}/crudo/*"]
  }
  statement {
    sid       = "MiraQueHay"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.datos.arn]
  }
  statement {
    sid       = "DejaElModelo"
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.datos.arn}/modelos/*"]
  }
  statement {
    sid       = "BajaLaImagen"
    actions   = ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"]
    resources = [aws_ecr_repository.nube.arn]
  }
  statement {
    sid       = "EntraEnElRegistro"
    actions   = ["ecr:GetAuthorizationToken"]
    resources = ["*"]
  }
  statement {
    sid       = "EscribeSuRegistro"
    actions   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["arn:aws:logs:*:*:log-group:/aws/sagemaker/*"]
  }
}

resource "aws_iam_role_policy" "trabajo" {
  name   = "lo-justo"
  role   = aws_iam_role.trabajo.id
  policy = data.aws_iam_policy_document.trabajo.json
}

# --- GitHub entra sin claves guardadas ---

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

data "aws_iam_policy_document" "confia_github" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["${var.repo}:ref:refs/heads/main"]
    }
  }
}

resource "aws_iam_role" "ci" {
  name               = "compas-ci"
  assume_role_policy = data.aws_iam_policy_document.confia_github.json
}

data "aws_iam_policy_document" "ci" {
  statement {
    sid       = "LanzaTrabajosDeCompas"
    actions   = ["sagemaker:CreateTrainingJob", "sagemaker:DescribeTrainingJob"]
    resources = ["arn:aws:sagemaker:*:*:training-job/compas-*"]
  }
  statement {
    sid = "SubeLaImagen"
    actions = [
      "ecr:BatchCheckLayerAvailability", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart",
      "ecr:CompleteLayerUpload", "ecr:PutImage", "ecr:BatchGetImage"
    ]
    resources = [aws_ecr_repository.nube.arn]
  }
  statement {
    sid       = "EntraEnElRegistro"
    actions   = ["ecr:GetAuthorizationToken"]
    resources = ["*"]
  }
  statement {
    sid       = "EntregaSoloEseRol"
    actions   = ["iam:PassRole"]
    resources = [aws_iam_role.trabajo.arn]
    condition {
      test     = "StringEquals"
      variable = "iam:PassedToService"
      values   = ["sagemaker.amazonaws.com"]
    }
  }
}

resource "aws_iam_role_policy" "ci" {
  name   = "lanzar"
  role   = aws_iam_role.ci.id
  policy = data.aws_iam_policy_document.ci.json
}
