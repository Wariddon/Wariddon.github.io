# syntax=docker/dockerfile:1
# ---- ขั้น build: มี Go toolchain ครบ (ใหญ่ ~800 MB แต่ไม่ไปถึง production) ----
FROM golang:1.24-bookworm AS build
WORKDIR /src
# คัด go.mod/go.sum ก่อนโค้ด: ถ้า dependency ไม่เปลี่ยน layer นี้ใช้ cache ได้ ไม่ต้องดาวน์โหลดใหม่
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY . .
# CGO_ENABLED=0 = binary ไม่พึ่ง libc ใช้กับ image ที่ไม่มีอะไรเลยได้
# image เดียวมี 3 โปรแกรม: api, relay (outbox → Kafka), notifier (Kafka consumer) เลือกด้วย entrypoint
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    for c in api relay notifier; do \
      CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/bookroom-$c ./cmd/$c || exit 1; \
    done

# ---- ขั้น runtime: distroless ไม่มี shell, ไม่มี package manager, รันเป็น user nonroot ----
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/ /
# ใน container ต้องฟังทุก interface (เครือข่ายของ container แยกจากเครื่องอยู่แล้ว)
ENV ADDR=:8088
EXPOSE 8088
# ใช้เลข UID (65532 = nonroot ของ distroless) Kubernetes ตรวจ runAsNonRoot จากชื่อไม่ได้
USER 65532:65532
HEALTHCHECK --interval=10s --timeout=4s --start-period=10s --retries=3 CMD ["/bookroom-api", "healthcheck"]
ENTRYPOINT ["/bookroom-api"]
