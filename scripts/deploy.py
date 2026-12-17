# -*- coding: utf-8 -*-
"""把 src/ 同步到 pximill.com 服务器（Windows / macOS / Linux 通用，无需 rsync）。

用法：
    python scripts/deploy.py                 # 增量同步（只传大小不同的文件）
    python scripts/deploy.py --dry-run       # 只看会改什么，不实际传
    python scripts/deploy.py --force         # 强制全量重传
    python scripts/deploy.py --reload        # 同步后检查并重载 Nginx

连接信息全部从环境变量读取，不要把口令写进仓库：
    PXMILL_HOST     默认 43.143.31.75
    PXMILL_USER     默认 root
    PXMILL_PASSWORD 必填（由站主单独提供）
    PXMILL_REMOTE   默认 /var/www/pxmill
"""
from __future__ import annotations

import os
import posixpath
import sys
from pathlib import Path

import paramiko

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"

HOST = os.environ.get("PXMILL_HOST", "43.143.31.75")
USER = os.environ.get("PXMILL_USER", "root")
PASSWORD = os.environ.get("PXMILL_PASSWORD") or os.environ.get("PXMILL_SSH_PASSWORD")
REMOTE = os.environ.get("PXMILL_REMOTE", "/var/www/pxmill").rstrip("/")

DRY = "--dry-run" in sys.argv
FORCE = "--force" in sys.argv
RELOAD = "--reload" in sys.argv


def local_files() -> list[Path]:
    return sorted(p for p in SRC.rglob("*") if p.is_file())


def ensure_dir(sftp: paramiko.SFTPClient, path: str) -> None:
    parts = path.strip("/").split("/")
    cur = ""
    for part in parts:
        cur += "/" + part
        try:
            sftp.stat(cur)
        except IOError:
            sftp.mkdir(cur)


def remote_files(sftp: paramiko.SFTPClient, path: str) -> set[str]:
    found: set[str] = set()

    def walk(rel: str) -> None:
        full = posixpath.join(path, rel) if rel else path
        for entry in sftp.listdir_attr(full):
            rel_path = posixpath.join(rel, entry.filename) if rel else entry.filename
            if entry.st_mode is not None and (entry.st_mode & 0o040000):
                walk(rel_path)
            else:
                found.add(rel_path)

    walk("")
    return found


def main() -> int:
    if not SRC.is_dir():
        print(f"[FAIL] 源目录不存在：{SRC}")
        return 1
    if not PASSWORD:
        print("[FAIL] 未设置 PXMILL_PASSWORD 环境变量（口令由站主单独提供）")
        return 1

    files = local_files()
    total_bytes = sum(p.stat().st_size for p in files)
    print(f"本地 {len(files)} 个文件，{total_bytes / 1048576:.1f} MB → {HOST}:{REMOTE}")

    transport = paramiko.Transport((HOST, 22))
    transport.connect(username=USER, password=PASSWORD)
    sftp = paramiko.SFTPClient.from_transport(transport)

    uploaded = skipped = 0
    sent = 0
    for path in files:
        rel = path.relative_to(SRC).as_posix()
        remote = posixpath.join(REMOTE, rel)
        size = path.stat().st_size
        need = True
        if not FORCE:
            try:
                need = sftp.stat(remote).st_size != size
            except IOError:
                need = True
        if not need:
            skipped += 1
            continue
        if DRY:
            print(f"  would upload {rel} ({size / 1048576:.2f} MB)")
            uploaded += 1
            continue
        ensure_dir(sftp, posixpath.dirname(remote))
        sftp.put(str(path), remote)
        uploaded += 1
        sent += size

    removed = 0
    keep = {p.relative_to(SRC).as_posix() for p in files}
    if not DRY:
        for rel in sorted(remote_files(sftp, REMOTE) - keep):
            try:
                sftp.remove(posixpath.join(REMOTE, rel))
                removed += 1
                print(f"  removed {rel}")
            except IOError as exc:
                print(f"  [WARN] 删不掉 {rel}: {exc}")

    sftp.close()

    if RELOAD and not DRY:
        chan = transport.open_session()
        chan.exec_command("nginx -t && (systemctl reload nginx || nginx -s reload)")
        out = chan.makefile("r", -1).read().decode("utf-8", "replace")
        err = chan.makefile_stderr("r", -1).read().decode("utf-8", "replace")
        code = chan.recv_exit_status()
        print(out + err)
        print("nginx 重载完成" if code == 0 else f"[WARN] nginx 重载返回 {code}")
    transport.close()

    print(f"[OK] 上传 {uploaded} 个（{sent / 1048576:.1f} MB），跳过 {skipped} 个，删除 {removed} 个")
    if DRY:
        print("     （--dry-run，未真正写入）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
