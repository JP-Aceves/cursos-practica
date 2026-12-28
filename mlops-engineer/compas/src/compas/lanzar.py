"""Pide a SageMaker AI que entrene, espera y cuenta qué ha pasado y qué costó."""

import os
import sys
import time

import boto3

CUBO, ROL, IMAGEN = (os.environ[k] for k in ("CUBO", "ROL_TRABAJO", "IMAGEN"))
PRECIO_HORA = float(os.environ.get("PRECIO_HORA", "0"))


def main() -> None:
    hoy = sys.argv[1]
    sm, nombre = boto3.client("sagemaker"), f"compas-{hoy}-{int(time.time())}"
    sm.create_training_job(
        TrainingJobName=nombre,
        RoleArn=ROL,
        AlgorithmSpecification={"TrainingImage": IMAGEN, "TrainingInputMode": "File"},
        HyperParameters={"hoy": hoy},
        InputDataConfig=[
            {
                "ChannelName": "fotos",
                "DataSource": {
                    "S3DataSource": {
                        "S3DataType": "S3Prefix",
                        "S3Uri": f"s3://{CUBO}/crudo/",
                    }
                },
            }
        ],
        OutputDataConfig={"S3OutputPath": f"s3://{CUBO}/modelos/"},
        ResourceConfig={
            "InstanceType": "ml.c7i.xlarge",
            "InstanceCount": 1,
            "VolumeSizeInGB": 10,
        },
        StoppingCondition={"MaxRuntimeInSeconds": 900},
    )
    while True:
        r = sm.describe_training_job(TrainingJobName=nombre)
        if r["TrainingJobStatus"] not in ("InProgress", "Stopping"):
            break
        time.sleep(15)
    segundos = r.get("BillableTimeInSeconds", 0)
    print(nombre, r["TrainingJobStatus"], r.get("FailureReason", ""))
    print(f"{segundos} s facturados, {segundos / 3600 * PRECIO_HORA:.4f} USD")
    if r["TrainingJobStatus"] != "Completed":
        sys.exit(1)
    print(r["ModelArtifacts"]["S3ModelArtifacts"])


if __name__ == "__main__":
    main()
