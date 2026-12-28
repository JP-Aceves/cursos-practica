# AMI de Amazon Linux 2023: el nombre del parámetro público lo mantiene AWS.
data "aws_ssm_parameter" "al2023" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-${var.arquitectura}"
}

data "aws_iam_policy_document" "confianza_ec2" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "this" {
  name               = "${var.nombre}-ec2"
  assume_role_policy = data.aws_iam_policy_document.confianza_ec2.json
}

# Session Manager: se entra sin puerto 22, sin clave SSH y sin IP pública.
resource "aws_iam_role_policy_attachment" "ssm" {
  role       = aws_iam_role.this.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_instance_profile" "this" {
  name = "${var.nombre}-ec2"
  role = aws_iam_role.this.name
}

resource "aws_security_group" "this" {
  name_prefix = "${var.nombre}-ec2-"
  description = "Servidor ${var.nombre}: sin entrada, salida por HTTPS"
  vpc_id      = var.vpc_id
  lifecycle {
    create_before_destroy = true
  }
}

# Sin reglas de entrada. La salida se limita a HTTPS: actualizaciones y Session Manager.
resource "aws_vpc_security_group_egress_rule" "https" {
  security_group_id = aws_security_group.this.id
  description       = "HTTPS hacia fuera"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_instance" "this" {
  ami                         = data.aws_ssm_parameter.al2023.value
  instance_type               = var.tipo
  subnet_id                   = var.subred_id
  vpc_security_group_ids      = [aws_security_group.this.id]
  iam_instance_profile        = aws_iam_instance_profile.this.name
  associate_public_ip_address = var.ip_publica

  # IMDSv2: sin token de sesión, el servicio de metadatos no responde.
  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = var.saltos_imds
  }

  root_block_device {
    encrypted   = true
    volume_type = "gp3"
    volume_size = var.disco_gb
  }

  tags = { Name = var.nombre }

  # El parámetro público de AL2023 apunta siempre a la AMI más reciente: sin esto, cada AMI nueva
  # reemplazaría la instancia en el siguiente apply. Se actualiza a propósito, con taint o recreando.
  lifecycle {
    ignore_changes = [ami]
  }
}
