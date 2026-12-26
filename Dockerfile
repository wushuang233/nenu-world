FROM python:3.12-slim AS builder
WORKDIR /build
COPY build.py ./
COPY public/index.html public/avenue.jpg ./public/
COPY client ./client/
RUN python build.py

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /srv
COPY requirements.txt .
RUN python -m pip install --no-cache-dir --disable-pip-version-check -i https://pypi.tuna.tsinghua.edu.cn/simple --trusted-host pypi.tuna.tsinghua.edu.cn -r requirements.txt
COPY --from=builder /build/public/ /srv/public/
COPY server.py manage.py ./
USER 10001:10001
CMD ["python","server.py","--container"]
