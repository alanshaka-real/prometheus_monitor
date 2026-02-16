#!/bin/bash
# Download all Prometheus ecosystem components - latest versions, all Linux architectures
# Handles naming normalization for the distribute module's file pattern:
#   {name}-{version}.{os}-{arch}.tar.gz

set -e
BASE_DIR="/home/jeffding/wenmin/prometheus_monitor/prometheus_soft"
GITHUB="https://github.com"
MAX_PARALLEL=6

download_count=0
fail_count=0

# Download and optionally rename
download_file() {
    local url="$1"
    local dest_dir="$2"
    local dest_name="$3"  # empty means keep original name

    local filename="${dest_name:-$(basename "$url")}"
    local dest_path="${dest_dir}/${filename}"

    if [ -f "$dest_path" ]; then
        echo "  [SKIP] ${filename} (already exists)"
        return 0
    fi

    echo "  [DOWN] ${filename}"
    if curl -sL --fail -o "${dest_path}" "$url"; then
        download_count=$((download_count + 1))
        echo "  [ OK ] ${filename} ($(du -h "$dest_path" | cut -f1))"
    else
        fail_count=$((fail_count + 1))
        echo "  [FAIL] ${filename}"
        rm -f "$dest_path"
    fi
}

# Download a batch of files in parallel (up to MAX_PARALLEL)
download_batch() {
    local pids=()
    while [ $# -gt 0 ]; do
        download_file "$1" "$2" "$3" &
        pids+=($!)
        shift 3

        if [ ${#pids[@]} -ge $MAX_PARALLEL ]; then
            for pid in "${pids[@]}"; do wait "$pid" 2>/dev/null; done
            pids=()
        fi
    done
    for pid in "${pids[@]}"; do wait "$pid" 2>/dev/null; done
}

echo "========================================="
echo " Prometheus Software Package Downloader"
echo "========================================="
echo ""

# ─── 1. node_exporter (naming matches perfectly) ───
echo "▶ [1/8] node_exporter v1.10.2"
VER="1.10.2"
DEST="${BASE_DIR}/node_exporter"
REPO="${GITHUB}/prometheus/node_exporter/releases/download/v${VER}"
for arch in 386 amd64 arm64 armv5 armv6 armv7 mips mips64 mips64le mipsle ppc64 ppc64le riscv64 s390x; do
    download_file "${REPO}/node_exporter-${VER}.linux-${arch}.tar.gz" "$DEST" "" &
done
wait
echo ""

# ─── 2. blackbox_exporter (naming matches perfectly) ───
echo "▶ [2/8] blackbox_exporter v0.28.0"
VER="0.28.0"
DEST="${BASE_DIR}/blackbox_exporter"
REPO="${GITHUB}/prometheus/blackbox_exporter/releases/download/v${VER}"
for arch in 386 amd64 arm64 armv5 armv6 armv7 mips mips64 mips64le mipsle ppc64 ppc64le riscv64 s390x; do
    download_file "${REPO}/blackbox_exporter-${VER}.linux-${arch}.tar.gz" "$DEST" "" &
done
wait
echo ""

# ─── 3. process_exporter (rename: process-exporter → process_exporter) ───
echo "▶ [3/8] process_exporter v0.8.7 (from process-exporter)"
VER="0.8.7"
DEST="${BASE_DIR}/process_exporter"
REPO="${GITHUB}/ncabatoff/process-exporter/releases/download/v${VER}"
for arch in 386 amd64 arm64 armv6 armv7 ppc64 ppc64le; do
    download_file "${REPO}/process-exporter-${VER}.linux-${arch}.tar.gz" "$DEST" "process_exporter-${VER}.linux-${arch}.tar.gz" &
done
wait
echo ""

# ─── 4. mysql_exporter (rename: mysqld_exporter → mysql_exporter) ───
echo "▶ [4/8] mysql_exporter v0.18.0 (from mysqld_exporter)"
VER="0.18.0"
DEST="${BASE_DIR}/mysql_exporter"
REPO="${GITHUB}/prometheus/mysqld_exporter/releases/download/v${VER}"
for arch in 386 amd64 arm64 armv5 armv6 armv7 mips mips64 mips64le mipsle ppc64 ppc64le riscv64 s390x; do
    download_file "${REPO}/mysqld_exporter-${VER}.linux-${arch}.tar.gz" "$DEST" "mysql_exporter-${VER}.linux-${arch}.tar.gz" &
done
wait
echo ""

# ─── 5. redis_exporter (strip v prefix from version) ───
echo "▶ [5/8] redis_exporter v1.81.0"
ORIG_VER="v1.81.0"
VER="1.81.0"
DEST="${BASE_DIR}/redis_exporter"
REPO="${GITHUB}/oliver006/redis_exporter/releases/download/${ORIG_VER}"
for arch in 386 amd64 arm arm64 mips64 mips64le ppc64 ppc64le s390x; do
    download_file "${REPO}/redis_exporter-${ORIG_VER}.linux-${arch}.tar.gz" "$DEST" "redis_exporter-${VER}.linux-${arch}.tar.gz" &
done
wait
echo ""

# ─── 6. nginx_exporter (rename from nginx-prometheus-exporter) ───
echo "▶ [6/8] nginx_exporter v1.5.1 (from nginx-prometheus-exporter)"
VER="1.5.1"
DEST="${BASE_DIR}/nginx_exporter"
REPO="${GITHUB}/nginxinc/nginx-prometheus-exporter/releases/download/v${VER}"
for arch in 386 amd64 arm64 armv5 armv6 armv7 ppc64 ppc64le riscv64 s390x; do
    ORIG_NAME="nginx-prometheus-exporter_${VER}_linux_${arch}.tar.gz"
    NEW_NAME="nginx_exporter-${VER}.linux-${arch}.tar.gz"
    download_file "${REPO}/${ORIG_NAME}" "$DEST" "$NEW_NAME" &
done
# mips variants have different naming
for arch in mips64_softfloat mips64le_softfloat; do
    clean_arch="${arch%_softfloat}"
    ORIG_NAME="nginx-prometheus-exporter_${VER}_linux_${arch}.tar.gz"
    NEW_NAME="nginx_exporter-${VER}.linux-${clean_arch}.tar.gz"
    download_file "${REPO}/${ORIG_NAME}" "$DEST" "$NEW_NAME" &
done
wait
echo ""

# ─── 7. cadvisor (binary only → package into tar.gz) ───
echo "▶ [7/8] cadvisor v0.56.2 (packaging binary into tar.gz)"
VER="0.56.2"
DEST="${BASE_DIR}/cadvisor"
REPO="${GITHUB}/google/cadvisor/releases/download/v${VER}"
for arch in amd64 arm64; do
    TMPDIR=$(mktemp -d)
    BINNAME="cadvisor-v${VER}-linux-${arch}"
    TARNAME="cadvisor-${VER}.linux-${arch}.tar.gz"

    if [ -f "${DEST}/${TARNAME}" ]; then
        echo "  [SKIP] ${TARNAME} (already exists)"
    else
        echo "  [DOWN] ${BINNAME} → ${TARNAME}"
        if curl -sL --fail -o "${TMPDIR}/cadvisor" "${REPO}/${BINNAME}"; then
            chmod +x "${TMPDIR}/cadvisor"
            mkdir -p "${TMPDIR}/cadvisor-${VER}.linux-${arch}"
            mv "${TMPDIR}/cadvisor" "${TMPDIR}/cadvisor-${VER}.linux-${arch}/cadvisor"
            tar -czf "${DEST}/${TARNAME}" -C "${TMPDIR}" "cadvisor-${VER}.linux-${arch}"
            echo "  [ OK ] ${TARNAME} ($(du -h "${DEST}/${TARNAME}" | cut -f1))"
            download_count=$((download_count + 1))
        else
            echo "  [FAIL] ${BINNAME}"
            fail_count=$((fail_count + 1))
        fi
    fi
    rm -rf "$TMPDIR"
done
echo ""

# ─── 8. prometheus server (naming matches perfectly) ───
echo "▶ [8/8] prometheus v3.2.1"
VER="3.2.1"
DEST="${BASE_DIR}/prometheus"
REPO="${GITHUB}/prometheus/prometheus/releases/download/v${VER}"
for arch in 386 amd64 arm64 armv5 armv6 armv7 mips mips64 mips64le mipsle ppc64 ppc64le riscv64 s390x; do
    download_file "${REPO}/prometheus-${VER}.linux-${arch}.tar.gz" "$DEST" "" &
done
wait
echo ""

echo "========================================="
echo " Download complete!"
echo " Success: ${download_count}"
echo " Failed:  ${fail_count}"
echo "========================================="
