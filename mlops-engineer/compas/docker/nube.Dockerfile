# La imagen de entrenar, con la puerta que espera SageMaker AI.
ARG BASE=compas-entrenar:local
FROM ${BASE}
USER root
RUN printf '#!/bin/sh\nexec python -m compas.nube\n' > /usr/local/bin/train \
    && chmod +x /usr/local/bin/train
ENTRYPOINT []
CMD ["train"]
